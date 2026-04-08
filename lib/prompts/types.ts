/**
 * BOSS Prompt Manager — Domain Model
 */

/* ── Core Entities ───────────────────────────────────────── */

export type PromptKind = 'app' | 'agent' | 'workflow' | 'general' | 'template';
export type PromptStatus = 'draft' | 'review' | 'approved' | 'published' | 'archived';
export type PromptMode = 'safe' | 'bold' | 'experimental' | 'enterprise';
export type PromptVisibility = 'private' | 'team' | 'org' | 'marketplace';
// BlockCategory is a string, not a fixed enum — new categories can be created dynamically
// as LLMs evolve and new prompt patterns emerge. The system adapts.
export type BlockCategory = string;

export interface PromptRecord {
  id: string;
  userId: string;
  name: string;
  slug: string;
  kind: PromptKind;
  description?: string;
  status: PromptStatus;
  modeDefault: PromptMode;
  sourceType: 'manual' | 'enhanced' | 'generated' | 'imported' | 'cloned';
  currentVersionId?: string;
  visibility: PromptVisibility;
  isLocked: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  id: string;
  promptId: string;
  versionNumber: number;
  changelog?: string;
  rawText: string;
  compiledText: string;
  blocks: PromptBlockInstance[];
  mode: PromptMode;
  lintScore?: number;
  tokenEstimate?: number;
  createdBy: string;
  createdAt: string;
}

export interface PromptSource {
  platform: string;        // 'chatgpt' | 'claude' | 'gemini' | 'copilot' | 'custom' | 'boss' | etc.
  model?: string;          // 'gpt-4o' | 'claude-sonnet' | etc.
  url?: string;            // link to original conversation if available
  author?: string;         // who created it
  importedAt: string;      // when it was imported
  notes?: string;          // any context about the source
}

export interface PromptBlockDefinition {
  id: string;
  key: string;
  label: string;
  category: BlockCategory;
  contentTemplate: string;
  description?: string;
  defaultWeight: number;
  isSystem: boolean;
  isLocked: boolean;
  source?: PromptSource;   // where this block came from
}

export interface PromptBlockInstance {
  id: string;
  definitionId?: string;
  category: BlockCategory;
  label: string;
  content: string;
  sortOrder: number;
  weight: number;
  enabled: boolean;
  locked: boolean;
  required: boolean;
}

export interface PromptRun {
  id: string;
  promptId?: string;
  provider: string;
  status: 'running' | 'succeeded' | 'failed';
  inputText: string;
  outputText?: string;
  latencyMs?: number;
  estimatedCost?: number;
  tokenIn?: number;
  tokenOut?: number;
  error?: string;
  createdAt: string;
}

/* ── Compiler ────────────────────────────────────────────── */

export interface CompileInput {
  blocks: PromptBlockInstance[];
  mode: PromptMode;
  platform: 'boss_ceo' | 'cintrico_enterprise';
  variables?: Record<string, string>;
}

export interface CompileOutput {
  compiledText: string;
  tokenEstimate: number;
  warnings: string[];
}

/* ── Enhancer ────────────────────────────────────────────── */

export interface EnhanceInput {
  rawText: string;
  mode: PromptMode;
  target: PromptKind;
  platform: 'boss_ceo' | 'cintrico_enterprise';
}

export interface EnhanceOutput {
  safe: string;
  bold: string;
  experimental: string;
  enterprise: string;
  warnings: string[];
  improvements: string[];
}

/* ── Execution Provider ──────────────────────────────────── */

export interface RunInput {
  prompt: string;
  provider: string;
  maxTokens?: number;
}

export interface RunOutput {
  text: string;
  latencyMs: number;
  tokenIn: number;
  tokenOut: number;
  estimatedCost: number;
}

/* ── Factory ─────────────────────────────────────────────── */

export interface AppFactoryInput {
  appName: string;
  appType: string;
  features: string[];
  uiLevel: 'minimal' | 'standard' | 'premium';
  aiUsage: 'none' | 'basic' | 'heavy' | 'core';
  platform: 'boss_ceo' | 'cintrico_enterprise';
  integrations: string[];
}

export interface AgentFactoryInput {
  agentName: string;
  role: string;
  tools: string[];
  personality: string;
  memoryType: 'none' | 'session' | 'persistent';
  governanceLevel: 'none' | 'basic' | 'strict';
}

export interface WorkflowFactoryInput {
  workflowName: string;
  trigger: string;
  steps: string[];
  approvalRequired: boolean;
  outputFormat: string;
}
