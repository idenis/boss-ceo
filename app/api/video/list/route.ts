// ─────────────────────────────────────────────────────────────
// BOSS Video · List Saved Compositions API
// GET /api/video/list
// Returns saved compositions from Supabase for authenticated users.
// Free-tier users manage their list entirely in localStorage on the client.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization') ?? '';
    const token = authHeader.replace('Bearer ', '').trim() || undefined;

    if (!token || !SB_URL || !SB_ANON) {
      // Signal client to read from localStorage
      return NextResponse.json({ videos: [], storage: 'local' });
    }

    const sb = createClient(SB_URL, SB_ANON, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    const { data: { user }, error: userErr } = await sb.auth.getUser();
    if (userErr || !user) {
      return NextResponse.json({ videos: [], storage: 'local' });
    }

    const { data, error } = await sb
      .from('boss_projects')
      .select('id, title, content, created_at')
      .eq('user_id', user.id)
      .eq('type', 'video')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ videos: [], storage: 'local' });
    }

    const videos = (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      composition: row.content,
      createdAt: row.created_at,
      storage: 'supabase',
    }));

    return NextResponse.json({ videos, storage: 'supabase' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'List failed', detail: message }, { status: 500 });
  }
}
