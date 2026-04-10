// ─────────────────────────────────────────────────────────────
// BOSS Video · Save Composition API
// POST /api/video/save  — saves to Supabase (authed) or responds
//   with the data to be stored in localStorage (free tier).
// GET  /api/video/list  — list saved compositions for current user
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { VideoComposition } from '@/lib/video/scene-generator';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

function getSupabase(token?: string) {
  if (!SB_URL || !SB_ANON) return null;
  return createClient(SB_URL, SB_ANON, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as {
      composition: VideoComposition;
      title?: string;
    };

    const { composition, title } = body;
    if (!composition) {
      return NextResponse.json({ error: 'composition is required' }, { status: 400 });
    }

    // Check for auth token
    const authHeader = request.headers.get('authorization') ?? '';
    const token = authHeader.replace('Bearer ', '').trim() || undefined;

    if (token && SB_URL) {
      const sb = getSupabase(token);
      if (sb) {
        // Get the current user
        const { data: { user }, error: userErr } = await sb.auth.getUser();
        if (userErr || !user) {
          // Fall through to localStorage mode
        } else {
          const { data, error } = await sb
            .from('boss_projects')
            .insert({
              user_id: user.id,
              type: 'video',
              title: title ?? composition.title ?? 'Untitled Video',
              content: composition,
              created_at: new Date().toISOString(),
            })
            .select('id')
            .single();

          if (!error && data) {
            return NextResponse.json({ saved: true, id: data.id, storage: 'supabase' });
          }
        }
      }
    }

    // Free-tier fallback: return a generated ID for localStorage save
    const id = `bv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    return NextResponse.json({ saved: true, id, storage: 'local' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Save failed', detail: message }, { status: 500 });
  }
}
