'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Badge } from '@/components/ui';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export default function DebugPage() {
  const [info, setInfo] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const result: any = { steps: [] };

      // 1. Check session
      const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
      result.session = session ? { user: session.user.email, id: session.user.id, hasToken: !!session.access_token } : { error: sessionErr?.message || 'No session' };
      result.steps.push(session ? '1. Auth: OK' : '1. Auth: NO SESSION');

      if (!session) { setInfo(result); return; }

      // 2. Check profile
      const { data: profile, error: profileErr } = await supabase.from('boss_profiles').select('*').eq('user_id', session.user.id).single();
      result.profile = profile || { error: profileErr?.message };
      result.steps.push(profile ? '2. Profile: OK' : '2. Profile: ' + (profileErr?.message || 'missing'));

      // 3. Check keys directly from Supabase
      const { data: keys, error: keysErr } = await supabase.from('boss_user_keys').select('id, provider, key_hint, is_active, created_at').eq('user_id', session.user.id);
      result.keys = keys || { error: keysErr?.message };
      result.steps.push(keys?.length ? `3. Keys: ${keys.length} found` : '3. Keys: ' + (keysErr?.message || 'none'));

      // 4. Check Edge Function
      try {
        const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
          headers: { Authorization: 'Bearer ' + session.access_token },
        });
        const body = await res.text();
        result.edgeFunction = { status: res.status, body: body.slice(0, 500) };
        result.steps.push(`4. Edge Function: ${res.status}`);
      } catch (err: any) {
        result.edgeFunction = { error: err.message };
        result.steps.push('4. Edge Function: ' + err.message);
      }

      setInfo(result);
    })();
  }, []);

  return (
    <div className="max-w-2xl mx-auto p-6 font-mono text-sm">
      <h1 className="text-lg font-bold mb-4">BOSS Debug</h1>
      {!info ? (
        <div>Loading...</div>
      ) : (
        <>
          <div className="mb-4 space-y-1.5">
            {info.steps.map((s: string, i: number) => {
              const ok = s.includes('OK') || s.includes('found');
              return (
                <div key={i}>
                  <Badge color={ok ? 'success' : 'error'} size="sm">{s}</Badge>
                </div>
              );
            })}
          </div>
          <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto text-xs">{JSON.stringify(info, null, 2)}</pre>
        </>
      )}
    </div>
  );
}
