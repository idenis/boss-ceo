/**
 * BOSS Capture — AI Provider Abstraction Layer
 *
 * Strict abstraction: NO direct LLM calls outside this layer.
 * Two implementations:
 *   1. BYOKProvider — uses boss-proxy Edge Function (current)
 *   2. AgentProvider — uses BOSS Agent Engine (future stub)
 */

import { supabase } from '@/lib/supabase';
import type { AIProvider, StepGenerationInput, StepGenerationOutput, CaptureEvent, GuideStep, GenerateGuideInput } from './types';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/* ── BYOK Provider (Current) ────────────────────────────── */

export class BYOKProvider implements AIProvider {
  private async callProxy(messages: any[], maxTokens: number = 4000): Promise<string> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not authenticated');

    const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + session.access_token,
      },
      body: JSON.stringify({
        provider: 'anthropic',
        app: 'capture',
        model: 'claude-sonnet-4-20250514',
        max_tokens: maxTokens,
        messages,
      }),
    });

    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error || data));
    }

    return data.content?.[0]?.text || '';
  }

  async generateSteps(input: StepGenerationInput): Promise<StepGenerationOutput> {
    const eventsJson = input.events.map((e, i) => ({
      step: i + 1,
      action: e.action,
      element: e.elementText || e.elementTag || e.selector,
      url: e.url,
      value: e.value,
    }));

    const text = await this.callProxy([{
      role: 'user',
      content: `You are BOSS Capture's SOP Generator. Convert these raw UI interaction events into a clear, professional step-by-step guide.

Raw events:
${JSON.stringify(eventsJson, null, 2)}

${input.context ? `Context: ${input.context}` : ''}
Tone: ${input.tone || 'professional'}

Return ONLY a JSON object:
{
  "title": "Short descriptive title for this guide",
  "description": "One sentence summary of what this guide covers",
  "steps": [
    {
      "id": "step-1",
      "stepNumber": 1,
      "title": "Short action title (e.g., 'Open the Settings page')",
      "description": "Clear description of what to do and why",
      "action": "click|type|navigate|select",
      "url": "page URL if navigation"
    }
  ]
}

Rules:
- Group related micro-events into logical steps (e.g., multiple clicks in a form = one "Fill out the form" step)
- Remove noise (accidental clicks, scrolls that don't matter)
- Write titles as imperative verbs: "Click", "Navigate to", "Enter", "Select"
- Descriptions should explain WHY, not just WHAT
- 3-15 steps typically. Merge trivial actions, expand complex ones.
- Return ONLY valid JSON.`,
    }]);

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');
      const parsed = JSON.parse(jsonMatch[0]);

      return {
        title: parsed.title || 'Untitled Guide',
        description: parsed.description || '',
        steps: (parsed.steps || []).map((s: any, i: number) => ({
          id: s.id || `step-${i + 1}`,
          stepNumber: s.stepNumber || i + 1,
          title: s.title || `Step ${i + 1}`,
          description: s.description || '',
          action: s.action,
          url: s.url,
        })),
        tokensUsed: Math.round(text.length * 1.3),
      };
    } catch {
      throw new Error('Failed to parse AI response: ' + text.slice(0, 200));
    }
  }

  async generateTitle(events: CaptureEvent[]): Promise<string> {
    const urls = [...new Set(events.map(e => e.url))];
    const actions = events.slice(0, 5).map(e => `${e.action} on ${e.elementText || e.elementTag}`).join(', ');

    const text = await this.callProxy([{
      role: 'user',
      content: `Generate a short title (5-8 words) for a screen recording that covers: ${actions}. URLs visited: ${urls.join(', ')}. Return ONLY the title, no quotes.`,
    }], 100);

    return text.trim().replace(/^["']|["']$/g, '') || 'Screen Recording';
  }

  async summarizeVideo(transcript: string): Promise<StepGenerationOutput> {
    const text = await this.callProxy([{
      role: 'user',
      content: `Convert this video transcript into a step-by-step SOP guide.

Transcript:
${transcript.slice(0, 8000)}

Return ONLY a JSON object with: { "title": "...", "description": "...", "steps": [{ "id": "step-1", "stepNumber": 1, "title": "...", "description": "..." }] }`,
    }]);

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch![0]);
      return {
        title: parsed.title,
        description: parsed.description,
        steps: parsed.steps,
        tokensUsed: Math.round(text.length * 1.3),
      };
    } catch {
      throw new Error('Failed to parse video summary');
    }
  }
  async generateGuide(input: GenerateGuideInput): Promise<StepGenerationOutput> {
    const styleGuide: Record<string, string> = {
      tutorial: 'Write as a friendly tutorial with explanations of WHY at each step. Include learning context.',
      sop: 'Write as a formal Standard Operating Procedure. Be precise, no ambiguity. Include responsible parties and verification steps.',
      checklist: 'Write as a checklist with checkable items. Each step should be a single actionable item.',
      walkthrough: 'Write as a visual walkthrough. Describe what the user should see at each step and where to click/type.',
    };

    const text = await this.callProxy([{
      role: 'user',
      content: `You are BOSS Capture's Guide Generator. Create a comprehensive step-by-step guide.

TOPIC: ${input.topic}
${input.audience ? `AUDIENCE: ${input.audience}` : ''}
DETAIL LEVEL: ${input.detail || 'standard'}
STYLE: ${input.style || 'walkthrough'}

${styleGuide[input.style || 'walkthrough']}

Return ONLY a JSON object:
{
  "title": "Clear, descriptive title for this guide",
  "description": "One-paragraph summary of what this guide covers and who it's for",
  "steps": [
    {
      "id": "step-1",
      "stepNumber": 1,
      "title": "Clear action title (imperative verb: Click, Navigate, Enter, Select, Configure...)",
      "description": "Detailed description. Include: what to do, where to find it, what it should look like, and why this step matters.${input.includeWarnings ? ' Add ⚠️ WARNING: notes for common mistakes.' : ''}${input.includeTips ? ' Add 💡 TIP: notes for pro tips and shortcuts.' : ''}",
      "action": "click|type|navigate|configure|verify|review"
    }
  ]
}

Rules:
- ${input.detail === 'brief' ? '5-8 steps, concise' : input.detail === 'detailed' ? '10-20 steps, very thorough, break complex actions into sub-steps' : '8-15 steps, balanced detail'}
- Every step title starts with an imperative verb
- Descriptions explain both WHAT and WHY
- Include specific UI elements, button names, menu paths where relevant
- If a step could go wrong, mention what to check
${input.includeWarnings ? '- Include ⚠️ WARNING notes for steps where users commonly make mistakes' : ''}
${input.includeTips ? '- Include 💡 TIP notes for efficiency shortcuts and best practices' : ''}
- Return ONLY valid JSON`,
    }], 6000);

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON in response');
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        title: parsed.title || input.topic,
        description: parsed.description || '',
        steps: (parsed.steps || []).map((s: any, i: number) => ({
          id: s.id || `step-${i + 1}`,
          stepNumber: s.stepNumber || i + 1,
          title: s.title || `Step ${i + 1}`,
          description: s.description || '',
          action: s.action,
        })),
        tokensUsed: Math.round(text.length * 1.3),
      };
    } catch {
      throw new Error('Failed to generate guide');
    }
  }
}

/* ── Agent Provider (Future — Cintrico Enterprise) ──────── */

export class AgentProvider implements AIProvider {
  async generateSteps(_input: StepGenerationInput): Promise<StepGenerationOutput> {
    // Future: use BOSS Agent Engine with native key management
    throw new Error('AgentProvider not yet available. Upgrade to Cintrico Enterprise.');
  }

  async generateTitle(_events: CaptureEvent[]): Promise<string> {
    throw new Error('AgentProvider not yet available.');
  }

  async summarizeVideo(_transcript: string): Promise<StepGenerationOutput> {
    throw new Error('AgentProvider not yet available.');
  }
  async generateGuide(_input: GenerateGuideInput): Promise<StepGenerationOutput> {
    throw new Error('AgentProvider not yet available.');
  }
}

/* ── Factory ─────────────────────────────────────────────── */

export function getAIProvider(): AIProvider {
  // Future: check if running in Cintrico Enterprise context
  // if (isCintricoEnterprise()) return new AgentProvider();
  return new BYOKProvider();
}
