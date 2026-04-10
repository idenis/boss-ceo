'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/**
 * Hook to manage GitHub token via the encrypted vault (boss-proxy/keys).
 *
 * - Reads the token from AES-256-GCM encrypted storage on mount
 * - Provides saveToken / removeToken to manage the key
 * - Never stores the token in localStorage or any unencrypted client storage
 * - Caches only in React state for the lifetime of the component
 */
export function useGitHubToken() {
  const [token, setToken] = useState<string | null>(null);
  const [keyId, setKeyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  // Fetch from vault on mount
  useEffect(() => {
    (async () => {
      const { data: { session: s } } = await supabase.auth.getSession();
      if (!s) { setLoading(false); return; }
      setSession(s);
      try {
        const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
          headers: { Authorization: 'Bearer ' + s.access_token },
        });
        const keys = await res.json();
        if (Array.isArray(keys)) {
          const ghKey = keys.find((k: any) => k.provider === 'github');
          if (ghKey) {
            // The vault returns the decrypted key when fetched by the owning user
            setToken(ghKey.api_key || ghKey.decrypted_key || null);
            setKeyId(ghKey.id);
          }
        }
      } catch { /* vault unreachable — token stays null */ }
      setLoading(false);
    })();
  }, []);

  /**
   * Encrypt & save a new GitHub token to the vault.
   * Returns true on success.
   */
  const saveToken = useCallback(async (newToken: string): Promise<boolean> => {
    let s = session;
    if (!s) {
      const { data } = await supabase.auth.getSession();
      s = data.session;
      if (!s) return false;
      setSession(s);
    }
    try {
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + s.access_token,
        },
        body: JSON.stringify({ provider: 'github', api_key: newToken.trim() }),
      });
      if (!res.ok) return false;

      // Re-fetch keys to get the new key's id
      const listRes = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
        headers: { Authorization: 'Bearer ' + s.access_token },
      });
      const keys = await listRes.json();
      if (Array.isArray(keys)) {
        const ghKey = keys.find((k: any) => k.provider === 'github');
        if (ghKey) {
          setToken(ghKey.api_key || ghKey.decrypted_key || newToken);
          setKeyId(ghKey.id);
        } else {
          // Fallback: we just saved it, trust it's there
          setToken(newToken);
        }
      } else {
        setToken(newToken);
      }
      return true;
    } catch {
      return false;
    }
  }, [session]);

  /**
   * Remove the GitHub token from the encrypted vault.
   */
  const removeToken = useCallback(async (): Promise<boolean> => {
    let s = session;
    if (!s) {
      const { data } = await supabase.auth.getSession();
      s = data.session;
      if (!s) return false;
      setSession(s);
    }
    if (!keyId) return false;
    try {
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + s.access_token,
        },
        body: JSON.stringify({ id: keyId }),
      });
      if (!res.ok) return false;
      setToken(null);
      setKeyId(null);
      return true;
    } catch {
      return false;
    }
  }, [session, keyId]);

  return { token, loading, saveToken, removeToken };
}
