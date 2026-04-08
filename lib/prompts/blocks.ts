/**
 * BOSS Prompt Manager — Default block library
 */

import type { PromptBlockDefinition } from './types';

export const DEFAULT_BLOCKS: PromptBlockDefinition[] = [
  // Role
  { id: 'role-expert', key: 'role-expert', label: 'Expert Role', category: 'role', contentTemplate: 'You are a {{expertise}} expert with deep experience in {{domain}}.', description: 'Define the AI persona', defaultWeight: 8, isSystem: true, isLocked: false },
  { id: 'role-architect', key: 'role-architect', label: 'Architect Role', category: 'role', contentTemplate: 'You are a Principal Architect designing production-grade systems.', description: 'Senior technical leader', defaultWeight: 9, isSystem: true, isLocked: false },
  { id: 'role-writer', key: 'role-writer', label: 'Writer Role', category: 'role', contentTemplate: 'You are a professional writer. Clear, concise, persuasive.', description: 'Content creation persona', defaultWeight: 7, isSystem: true, isLocked: false },

  // Objective
  { id: 'obj-build', key: 'obj-build', label: 'Build Objective', category: 'objective', contentTemplate: 'Build a complete, production-ready {{deliverable}} that {{purpose}}.', description: 'What to create', defaultWeight: 9, isSystem: true, isLocked: false },
  { id: 'obj-analyze', key: 'obj-analyze', label: 'Analyze Objective', category: 'objective', contentTemplate: 'Analyze {{subject}} and provide actionable insights with data-driven recommendations.', description: 'Analysis task', defaultWeight: 8, isSystem: true, isLocked: false },
  { id: 'obj-refactor', key: 'obj-refactor', label: 'Refactor Objective', category: 'objective', contentTemplate: 'Refactor the existing {{target}} to improve {{quality}} without breaking functionality.', description: 'Improvement task', defaultWeight: 7, isSystem: true, isLocked: false },

  // Constraints
  { id: 'con-no-placeholder', key: 'con-no-placeholder', label: 'No Placeholders', category: 'constraints', contentTemplate: 'Never use placeholder text. No "Lorem ipsum", "Your Company", "John Doe". Use real or realistic data.', description: 'Force real content', defaultWeight: 9, isSystem: true, isLocked: false },
  { id: 'con-concise', key: 'con-concise', label: 'Be Concise', category: 'constraints', contentTemplate: 'Be direct and concise. Lead with the answer. Skip filler words and preamble.', description: 'Brevity constraint', defaultWeight: 6, isSystem: true, isLocked: false },
  { id: 'con-json-only', key: 'con-json-only', label: 'JSON Only Output', category: 'constraints', contentTemplate: 'Return ONLY valid JSON. No markdown, no explanation, no code fences.', description: 'Structured output', defaultWeight: 10, isSystem: true, isLocked: false },

  // Platform Rules
  { id: 'plat-boss-ceo', key: 'plat-boss-ceo', label: 'BOSS.CEO Rules', category: 'platform_rules', contentTemplate: 'Platform: BOSS.CEO. Browser-first. BYOK for AI. No backend agents. Lightweight and fast. Supabase for storage.', description: 'BOSS.CEO platform context', defaultWeight: 7, isSystem: true, isLocked: true },
  { id: 'plat-enterprise', key: 'plat-enterprise', label: 'Enterprise Rules', category: 'platform_rules', contentTemplate: 'Platform: Cintrico BOSS Enterprise. Multi-tenant. RLS enforcement. Council v3 orchestration. Service Engine governance. Full observability.', description: 'Enterprise platform context', defaultWeight: 8, isSystem: true, isLocked: true },

  // Architecture
  { id: 'arch-nextjs', key: 'arch-nextjs', label: 'Next.js Stack', category: 'architecture', contentTemplate: 'Tech stack: Next.js 15 App Router, React, TypeScript, Tailwind CSS, Supabase.', description: 'Standard BOSS stack', defaultWeight: 7, isSystem: true, isLocked: false },
  { id: 'arch-api', key: 'arch-api', label: 'API Design', category: 'architecture', contentTemplate: 'Design RESTful APIs with Zod validation, proper error handling, and typed responses.', description: 'API guidelines', defaultWeight: 6, isSystem: true, isLocked: false },

  // Features
  { id: 'feat-auth', key: 'feat-auth', label: 'Authentication', category: 'features', contentTemplate: 'Include Supabase Auth. Support OAuth (Google, GitHub, Microsoft) and email/password.', description: 'Auth requirement', defaultWeight: 7, isSystem: true, isLocked: false },
  { id: 'feat-responsive', key: 'feat-responsive', label: 'Responsive Design', category: 'features', contentTemplate: 'Mobile-first responsive. Use Tailwind breakpoints (sm, md, lg). Touch-friendly targets (44px min).', description: 'Mobile support', defaultWeight: 6, isSystem: true, isLocked: false },

  // Security
  { id: 'sec-input', key: 'sec-input', label: 'Input Validation', category: 'security', contentTemplate: 'Validate all user input with Zod. Sanitize before storage. Prevent XSS, SQL injection, CSRF.', description: 'Security basics', defaultWeight: 9, isSystem: true, isLocked: true },
  { id: 'sec-keys', key: 'sec-keys', label: 'Secret Management', category: 'security', contentTemplate: 'Never expose API keys in client code. Use environment variables. Encrypt at rest.', description: 'Key security', defaultWeight: 10, isSystem: true, isLocked: true },

  // Output
  { id: 'out-code', key: 'out-code', label: 'Code Output', category: 'output', contentTemplate: 'Return only code. No explanations. Include imports. Use TypeScript. Follow existing patterns.', description: 'Code-only response', defaultWeight: 8, isSystem: true, isLocked: false },
  { id: 'out-markdown', key: 'out-markdown', label: 'Markdown Output', category: 'output', contentTemplate: 'Return well-formatted Markdown with proper headings, lists, and code blocks.', description: 'Document response', defaultWeight: 6, isSystem: true, isLocked: false },

  // Style
  { id: 'sty-boss', key: 'sty-boss', label: 'BOSS Design System', category: 'style', contentTemplate: 'Use BOSS design: bg-[#FAFAF8], text-[#1A1A1A], accent #5DCAA5 (teal), #6B5CE7 (violet). Inter font. Rounded corners. 8pt grid.', description: 'Visual design rules', defaultWeight: 7, isSystem: true, isLocked: false },

  // Guardrails
  { id: 'guard-safe', key: 'guard-safe', label: 'Safety Guardrails', category: 'guardrails', contentTemplate: 'Do not generate harmful, illegal, or unethical content. Decline requests that violate safety policies.', description: 'Content safety', defaultWeight: 10, isSystem: true, isLocked: true },
];

// Dynamic category colors for unknown categories
const DYNAMIC_COLORS = ['#2563EB', '#D946EF', '#F97316', '#14B8A6', '#8B5CF6', '#EF4444', '#06B6D4', '#84CC16'];

export function getCategoryMeta(category: string): { label: string; icon: string; color: string } {
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  // Generate consistent meta for unknown categories
  const hash = category.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return {
    label: category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    icon: '📦',
    color: DYNAMIC_COLORS[hash % DYNAMIC_COLORS.length],
  };
}

export const SOURCE_PLATFORMS = [
  { id: 'chatgpt', label: 'ChatGPT', icon: '🟢' },
  { id: 'claude', label: 'Claude', icon: '🟤' },
  { id: 'gemini', label: 'Google Gemini', icon: '🔵' },
  { id: 'copilot', label: 'GitHub Copilot', icon: '⚫' },
  { id: 'perplexity', label: 'Perplexity', icon: '🟣' },
  { id: 'mistral', label: 'Mistral', icon: '🟠' },
  { id: 'grok', label: 'Grok', icon: '⚪' },
  { id: 'meta', label: 'Meta AI / Llama', icon: '🔷' },
  { id: 'boss', label: 'BOSS Platform', icon: '🟩' },
  { id: 'custom', label: 'Custom / Other', icon: '⬜' },
];

// Default categories — but the system accepts ANY category string.
// New categories discovered during import/analysis are added dynamically.
export const CATEGORY_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  role: { label: 'Role', icon: '🎭', color: '#6B5CE7' },
  objective: { label: 'Objective', icon: '🎯', color: '#D85A30' },
  constraints: { label: 'Constraints', icon: '⚠️', color: '#E8C86A' },
  platform_rules: { label: 'Platform', icon: '🏗', color: '#0F8A8A' },
  architecture: { label: 'Architecture', icon: '🔧', color: '#5DCAA5' },
  features: { label: 'Features', icon: '✨', color: '#C026A6' },
  execution: { label: 'Execution', icon: '⚡', color: '#D4531E' },
  security: { label: 'Security', icon: '🔒', color: '#DC2626' },
  observability: { label: 'Observability', icon: '📊', color: '#0891B2' },
  testing: { label: 'Testing', icon: '🧪', color: '#7C3AED' },
  output: { label: 'Output', icon: '📤', color: '#059669' },
  style: { label: 'Style', icon: '🎨', color: '#EC4899' },
  guardrails: { label: 'Guardrails', icon: '🛡', color: '#B91C1C' },
};
