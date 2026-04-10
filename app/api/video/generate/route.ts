// ─────────────────────────────────────────────────────────────
// BOSS Video · Generate API
// POST /api/video/generate
// Body: { prompt: string, pipeline?: string, duration?: number }
// Returns: { composition, status, duration, pipeline }
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import {
  generateScenesHeuristic,
  generateScenesWithAI,
  type VideoComposition,
} from '@/lib/video/scene-generator';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, pipeline = 'animated-explainer', duration } = body as {
      prompt?: string;
      pipeline?: string;
      duration?: number;
    };

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length < 3) {
      return NextResponse.json({ error: 'prompt is required' }, { status: 400 });
    }

    // Optional auth — richer output when logged in
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim() || undefined;

    let composition: VideoComposition;

    if (token && SB_URL) {
      try {
        composition = await generateScenesWithAI(prompt, token, SB_URL);
      } catch {
        composition = generateScenesHeuristic(prompt);
      }
    } else {
      composition = generateScenesHeuristic(prompt);
    }

    // If caller specified a target duration, trim/pad scenes proportionally
    if (duration && duration > 0) {
      const scale = duration / composition.totalDuration;
      composition.scenes = composition.scenes.map((s) => ({
        ...s,
        duration: Math.max(2, Math.round(s.duration * scale)),
      }));
      composition.totalDuration = composition.scenes.reduce((a, s) => a + s.duration, 0);
    }

    return NextResponse.json({
      composition,
      status: 'ready',
      duration: composition.totalDuration,
      pipeline,
      generatedWith: token ? 'ai' : 'heuristic',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Generation failed', detail: message }, { status: 500 });
  }
}
