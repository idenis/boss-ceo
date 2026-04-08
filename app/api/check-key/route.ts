import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return NextResponse.json({ error: 'No auth token', step: 'auth' });
  }

  const sb = createClient(SB_URL, SB_ANON);
  const { data: { user }, error: authError } = await sb.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json({ error: 'Invalid token', step: 'auth', detail: authError?.message });
  }

  // Check if profile exists
  const { data: profile, error: profileError } = await sb.from('boss_profiles').select('*').eq('user_id', user.id).single();

  // Check if keys exist
  const { data: keys, error: keysError } = await sb.from('boss_user_keys').select('id, provider, key_hint, is_active, created_at').eq('user_id', user.id);

  // Try calling the Edge Function
  let edgeFunctionResult = null;
  try {
    const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
      headers: { Authorization: 'Bearer ' + token },
    });
    edgeFunctionResult = { status: res.status, body: await res.text() };
  } catch (err: any) {
    edgeFunctionResult = { error: err.message };
  }

  return NextResponse.json({
    user: { id: user.id, email: user.email },
    profile: profile ? { exists: true, onboarding: profile.onboarding_complete, tier: profile.tier } : { exists: false, error: profileError?.message },
    keys: keys ? { count: keys.length, list: keys } : { count: 0, error: keysError?.message },
    edgeFunction: edgeFunctionResult,
  });
}
