/**
 * BOSS Capture — Type definitions
 * Shared across Video Mode, Guide Mode, AI Engine, and Viewer
 */

export type CaptureMode = 'video' | 'guide' | 'generate';
export type CaptureStatus = 'idle' | 'recording' | 'paused' | 'processing' | 'done' | 'error';

/* ── Capture Data Model ──────────────────────────────────── */

export interface Capture {
  id: string;
  userId: string;
  type: CaptureMode;
  title: string;
  description?: string;
  status: CaptureStatus;
  data: CaptureData;
  videoUrl?: string;
  shareUrl?: string;
  duration: number; // seconds
  createdAt: string;
  updatedAt: string;
}

export type CaptureData = VideoCaptureData | GuideCaptureData;

export interface VideoCaptureData {
  mode: 'video';
  resolution: { width: number; height: number };
  mimeType: string;
  size: number; // bytes
  hasAudio: boolean;
  hasCamera: boolean;
}

export interface GuideCaptureData {
  mode: 'guide';
  steps: GuideStep[];
  rawEvents: CaptureEvent[];
  generatedAt?: string;
}

/* ── Guide Mode ──────────────────────────────────────────── */

export interface CaptureEvent {
  action: 'click' | 'input' | 'navigation' | 'scroll' | 'select' | 'keypress';
  selector: string;
  elementText?: string;
  elementTag?: string;
  value?: string;
  url: string;
  timestamp: number;
  screenshot?: string; // base64 data URL
  bbox?: { x: number; y: number; width: number; height: number };
}

export interface GuideStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  screenshot?: string;
  action?: string;
  selector?: string;
  url?: string;
}

/* ── AI Provider Abstraction ─────────────────────────────── */

export interface StepGenerationInput {
  events: CaptureEvent[];
  context?: string;
  tone?: 'professional' | 'casual' | 'technical';
  language?: string;
}

export interface StepGenerationOutput {
  title: string;
  description: string;
  steps: GuideStep[];
  tokensUsed: number;
}

export interface GenerateGuideInput {
  topic: string;
  audience?: string;
  detail?: 'brief' | 'standard' | 'detailed';
  style?: 'tutorial' | 'sop' | 'checklist' | 'walkthrough';
  includeWarnings?: boolean;
  includeTips?: boolean;
}

export interface AIProvider {
  generateSteps(input: StepGenerationInput): Promise<StepGenerationOutput>;
  generateTitle(events: CaptureEvent[]): Promise<string>;
  summarizeVideo(transcript: string): Promise<StepGenerationOutput>;
  generateGuide(input: GenerateGuideInput): Promise<StepGenerationOutput>;
}

/* ── Upload ──────────────────────────────────────────────── */

export interface UploadResult {
  captureId: string;
  shareUrl: string;
  videoUrl?: string;
}

/* ── Analytics Events ────────────────────────────────────── */

export type CaptureAnalyticsEvent =
  | { type: 'capture_started'; mode: CaptureMode }
  | { type: 'capture_completed'; mode: CaptureMode; duration: number }
  | { type: 'capture_error'; mode: CaptureMode; error: string }
  | { type: 'upload_success'; captureId: string; size: number }
  | { type: 'upload_failure'; error: string }
  | { type: 'ai_generation_start' }
  | { type: 'ai_generation_complete'; tokensUsed: number; latencyMs: number }
  | { type: 'ai_generation_error'; error: string }
  | { type: 'share_link_copied'; captureId: string };
