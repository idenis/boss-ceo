/**
 * BOSS Prompt Manager — Compiler + Enhancer + Execution Provider
 * All AI execution goes through strict abstractions.
 */

import { supabase } from '@/lib/supabase';
import type {
  CompileInput, CompileOutput,
  EnhanceInput, EnhanceOutput,
  RunInput, RunOutput,
  PromptBlockInstance, PromptMode,
} from './types';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/* ── Compiler ────────────────────────────────────────────── */

const MODE_PREAMBLES: Record<PromptMode, string> = {
  safe: 'You are a careful, safety-conscious AI assistant. Prioritize accuracy, avoid speculation, and include appropriate caveats.',
  bold: 'You are a confident, decisive AI assistant. Take strong positions, be direct, and prioritize action over hedging.',
  experimental: 'You are an innovative, boundary-pushing AI. Explore unconventional approaches, think creatively, and push beyond standard patterns.',
  enterprise: 'You are an enterprise-grade AI system. Follow strict governance, include audit trails, respect compliance requirements, and produce production-ready output.',
};

const PLATFORM_RULES: Record<string, string> = {
  boss_ceo: `
PLATFORM: BOSS.CEO (Free Tier)
- Users provide their own API keys (BYOK)
- No backend agents available
- Client-triggered AI execution
- Lightweight, fast, browser-first`,
  cintrico_enterprise: `
PLATFORM: Cintrico BOSS Enterprise
- Managed API keys and agent orchestration
- Council v3 multi-agent execution
- Service Engine governance (5 ambient agents)
- Full observability, audit trails, budget controls
- Multi-tenant with RLS enforcement`,
};

export function compile(input: CompileInput): CompileOutput {
  const enabledBlocks = input.blocks
    .filter((b) => b.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const warnings: string[] = [];
  const sections: string[] = [];

  // Mode preamble
  sections.push(MODE_PREAMBLES[input.mode]);

  // Platform rules
  if (input.platform) {
    sections.push(PLATFORM_RULES[input.platform] || '');
  }

  // Blocks by category order
  const categoryOrder: string[] = ['role', 'objective', 'constraints', 'platform_rules', 'architecture', 'features', 'execution', 'security', 'observability', 'testing', 'output', 'style', 'guardrails'];

  for (const cat of categoryOrder) {
    const catBlocks = enabledBlocks.filter((b) => b.category === cat);
    for (const block of catBlocks) {
      let content = block.content;
      // Apply weight: repeat emphasis for high-weight blocks
      if (block.weight > 7) content = `[CRITICAL] ${content}`;
      else if (block.weight > 4) content = content;
      else content = `[Optional] ${content}`;

      // Variable interpolation
      if (input.variables) {
        for (const [key, val] of Object.entries(input.variables)) {
          content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val);
        }
      }

      sections.push(`## ${block.label}\n${content}`);
    }
  }

  // Lint warnings
  if (!enabledBlocks.some((b) => b.category === 'role')) warnings.push('Missing ROLE block — prompt may lack persona');
  if (!enabledBlocks.some((b) => b.category === 'output')) warnings.push('Missing OUTPUT block — response format unspecified');
  if (enabledBlocks.length < 3) warnings.push('Very few blocks enabled — prompt may be too vague');

  const compiledText = sections.filter(Boolean).join('\n\n');
  const tokenEstimate = Math.round(compiledText.length / 4);

  return { compiledText, tokenEstimate, warnings };
}

/* ── Enhancer ────────────────────────────────────────────── */

export async function enhance(input: EnhanceInput): Promise<EnhanceOutput> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({
      provider: 'anthropic', app: 'prompt-manager',
      model: 'claude-sonnet-4-20250514', max_tokens: 6000,
      messages: [{
        role: 'user',
        content: `You are the BOSS Prompt Enhancer. Take this raw prompt and produce 4 enhanced variants.

RAW PROMPT:
${input.rawText}

TARGET: ${input.target} prompt for ${input.platform}
REQUESTED MODE: ${input.mode}

Return ONLY a JSON object:
{
  "safe": "Conservative, accurate, well-guarded version...",
  "bold": "Confident, decisive, action-oriented version...",
  "experimental": "Creative, boundary-pushing, innovative version...",
  "enterprise": "Governance-compliant, auditable, production-grade version with security/observability requirements...",
  "warnings": ["Any issues with the original prompt"],
  "improvements": ["What was improved in each variant"]
}

Rules:
- Each variant must be a COMPLETE, usable prompt (not just a summary)
- Enterprise variant must include: security constraints, observability hooks, error handling, governance gates
- Bold variant should be 2x more assertive than the original
- Safe variant should add appropriate caveats and validation steps
- Return ONLY valid JSON`,
      }],
    }),
  });

  const data = await res.json();
  const text = data.content?.[0]?.text || '';
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Enhancement failed');
  return JSON.parse(jsonMatch[0]);
}

/* ── Execution Provider ──────────────────────────────────── */

export async function runPrompt(input: RunInput): Promise<RunOutput> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const start = Date.now();
  const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({
      provider: input.provider || 'anthropic', app: 'prompt-manager',
      model: 'claude-sonnet-4-20250514', max_tokens: input.maxTokens || 4000,
      messages: [{ role: 'user', content: input.prompt }],
    }),
  });

  const latencyMs = Date.now() - start;
  const data = await res.json();

  if (!res.ok || data.error) {
    throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
  }

  const text = data.content?.[0]?.text || '';
  const tokenIn = data.usage?.input_tokens || Math.round(input.prompt.length / 4);
  const tokenOut = data.usage?.output_tokens || Math.round(text.length / 4);

  return {
    text,
    latencyMs,
    tokenIn,
    tokenOut,
    estimatedCost: (tokenIn * 0.003 + tokenOut * 0.015) / 1000,
  };
}
