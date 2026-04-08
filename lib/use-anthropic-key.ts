'use client';

import { useState, useEffect } from 'react';
import { supabase } from './supabase';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export function useAnthropicKey() {
  const [user, setUser] = useState<any>(null);
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }
      setUser(session.user);
      try {
        const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
          headers: { Authorization: 'Bearer ' + session.access_token },
        });
        const keys = await res.json();
        setHasKey(Array.isArray(keys) && keys.some((k: any) => k.provider === 'anthropic'));
      } catch { /* */ }
      setLoading(false);
    })();
  }, []);

  return { user, hasKey, loading };
}
