/**
 * BOSS Capture — AI Provider Abstraction Layer
 *
 * Strict abstraction: NO direct LLM calls outside this layer.
 * Two implementations:
 *   1. BYOKProvider — uses boss-proxy Edge Function (current)
 *   2. AgentProvider — uses BOSS Agent Engine (future stub)
 */

import { supabase } from '@/lib/supabase';
import type { AIProvider, StepGenerationInput, StepGenerationOutput, CaptureEvent, GuideStep } from './types';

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
}

/* ── Factory ─────────────────────────────────────────────── */

export function getAIProvider(): AIProvider {
  // Future: check if running in Cintrico Enterprise context
  // if (isCintricoEnterprise()) return new AgentProvider();
  return new BYOKProvider();
}
