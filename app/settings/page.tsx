'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export default function SettingsPage() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [keys, setKeys] = useState<any[]>([]);
  const [usage, setUsage] = useState({ used: 0, limit: 50 });
  const [newProvider, setNewProvider] = useState('');
  const [newKey, setNewKey] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return; // Show sign-in prompt instead of redirect
      setSession(data.session);
      loadProfile(data.session);
      loadKeys(data.session);
      loadUsage(data.session);
    })();
  }, [router]);

  const loadProfile = async (s: any) => {
    const { data } = await supabase.from('boss_profiles').select('*').eq('user_id', s.user.id).single();
    setProfile(data);
  };

  const loadKeys = async (s: any) => {
    const res = await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
      headers: { Authorization: 'Bearer ' + s.access_token },
    });
    const data = await res.json();
    setKeys(Array.isArray(data) ? data : []);
  };

  const loadUsage = async (s: any) => {
    const { data } = await supabase.rpc('boss_daily_usage', { p_user_id: s.user.id });
    setUsage({ used: data?.[0]?.total_requests || 0, limit: 50 });
  };

  const addKey = async () => {
    if (!newProvider || !newKey.trim() || !session) return;
    await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ provider: newProvider, api_key: newKey.trim() }),
    });
    setNewProvider('');
    setNewKey('');
    setShowAdd(false);
    loadKeys(session);
  };

  const deleteKey = async (id: string) => {
    if (!confirm('Remove this API key?') || !session) return;
    await fetch(SB_URL + '/functions/v1/boss-proxy/keys', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ id }),
    });
    loadKeys(session);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const signInWith = async (provider: 'google' | 'github' | 'azure') => {
    // Always redirect back to boss.ceo (not www, not cintrico)
    const origin = typeof window !== 'undefined' && window.location.hostname.includes('localhost')
      ? window.location.origin
      : 'https://boss.ceo';
    console.log('[Auth] Redirect to:', origin + '/settings');
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: origin + '/settings' },
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error?.message?.includes('Invalid login')) {
        const { error: signUpErr } = await supabase.auth.signUp({ email, password });
        if (signUpErr) alert(signUpErr.message);
        else alert('Check your email to confirm your account.');
      } else if (error) alert(error.message);
    } else {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + '/settings' } });
      if (error) alert(error.message);
      else alert('Check your email for a sign-in link.');
    }
  };

  // Not signed in — show auth
  if (!session) {
    return (
      <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center gap-3 mb-6">
            <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-10 spin-slow" />
            <span className="font-bold text-lg tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-6 text-center">
            <h2 className="text-xl font-bold tracking-tight mb-1">Sign in</h2>
            <p className="text-sm text-gray-500 mb-5">Access your settings and API keys.</p>
            <div className="flex gap-2 mb-4">
              <button onClick={() => signInWith('google')} className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">Google</button>
              <button disabled className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-300 cursor-not-allowed" title="Coming soon">GitHub</button>
              <button disabled className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-300 cursor-not-allowed" title="Coming soon">Microsoft</button>
            </div>
            <div className="flex items-center gap-3 mb-4 text-xs text-gray-400"><div className="flex-1 h-px bg-gray-200" />or<div className="flex-1 h-px bg-gray-200" /></div>
            <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); signInWithEmail(f.get('email') as string, f.get('password') as string); }}>
              <input name="email" type="email" placeholder="you@company.com" className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] mb-2" />
              <input name="password" type="password" placeholder="Password (optional — leave blank for magic link)" className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] mb-4" />
              <button type="submit" className="w-full py-2.5 rounded-lg bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] transition-colors">Sign in</button>
            </form>
          </div>
          <p className="text-center text-[11px] text-gray-400 mt-4"><Link href="/" className="text-[#0F8A8A]">&larr; Back to Home</Link></p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <header className="flex items-center justify-between px-4 md:px-8 py-4 border-b border-gray-200">
        <div className="flex items-center gap-2.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-6 spin-slow" />
          <span className="font-bold text-[15px] tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span> / Settings</span>
        </div>
        <Link href="/" className="text-sm text-gray-500 hover:text-[#5DCAA5] transition-colors">&larr; Back</Link>
      </header>

      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Settings</h1>
        <p className="text-sm text-gray-500 mb-8">Manage your API keys, profile, and usage.</p>

        {/* API Keys */}
        <section className="mb-8">
          <h3 className="text-[15px] font-semibold mb-1 flex items-center gap-2">🔑 API Keys</h3>
          <p className="text-[11px] text-gray-400 mb-4">AES-256-GCM encrypted. Raw keys never visible after saving.</p>

          {keys.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-400 bg-white border border-gray-200 rounded-xl">No API keys yet.</div>
          ) : (
            <div className="space-y-2 mb-3">
              {keys.map((k) => (
                <div key={k.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold">{k.provider}</div>
                    <div className="font-mono text-xs text-gray-400">{k.key_hint}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-gray-400">{k.usage_count || 0} uses</div>
                    <button onClick={() => deleteKey(k.id)} className="text-xs text-red-500 hover:text-red-700 font-medium">Remove</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showAdd ? (
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2.5">
              <select value={newProvider} onChange={(e) => setNewProvider(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]">
                <option value="">Select provider...</option>
                <option value="anthropic">Anthropic (Claude)</option>
                <option value="openai">OpenAI (GPT)</option>
                <option value="groq">Groq</option>
                <option value="together">Together AI</option>
                <option value="cerebras">Cerebras</option>
              </select>
              <input type="password" value={newKey} onChange={(e) => setNewKey(e.target.value)}
                placeholder="Paste your API key..." className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono outline-none focus:border-[#5DCAA5]" />
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowAdd(false)} className="px-4 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-500">Cancel</button>
                <button onClick={addKey} className="px-4 py-1.5 text-sm bg-[#5DCAA5] text-white rounded-lg font-semibold">Encrypt & Save</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowAdd(true)} className="w-full py-3 border border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-[#5DCAA5] hover:text-[#5DCAA5] transition-colors">+ Add API Key</button>
          )}
        </section>

        {/* Usage */}
        <section className="mb-8">
          <h3 className="text-[15px] font-semibold mb-3 flex items-center gap-2">📊 Today&apos;s Usage</h3>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden mb-2">
            <div className="h-full bg-[#5DCAA5] rounded-full transition-all" style={{ width: `${Math.min((usage.used / usage.limit) * 100, 100)}%` }} />
          </div>
          <div className="text-xs text-gray-400">{usage.used} / {usage.limit} requests today (free tier)</div>
        </section>

        {/* Profile */}
        <section className="mb-8">
          <h3 className="text-[15px] font-semibold mb-3 flex items-center gap-2">👤 Profile</h3>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-[#5DCAA5] flex items-center justify-center text-black font-bold text-lg">
                {(profile?.display_name || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="font-semibold">{profile?.display_name || 'Loading...'}</div>
                <div className="text-xs text-gray-400">{session?.user?.email || '...'}</div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/onboarding" className="px-4 py-1.5 text-sm border border-gray-200 rounded-lg text-gray-600 hover:border-[#5DCAA5] transition-colors">Edit Profile</Link>
              <button onClick={signOut} className="px-4 py-1.5 text-sm border border-red-200 rounded-lg text-red-500 hover:bg-red-50 transition-colors">Sign Out</button>
            </div>
          </div>
        </section>

        {/* Enterprise CTA */}
        <section className="bg-gradient-to-br from-[#5DCAA5]/5 to-[#6B5CE7]/5 border border-gray-200 rounded-xl p-6 text-center">
          <h3 className="font-semibold mb-2">Need more power?</h3>
          <p className="text-[13px] text-gray-500 mb-4">BOSS Enterprise gives you 70 studios, 38 agents, persistent memory, and managed API keys.</p>
          <a href="https://cintrico.com" className="inline-block px-6 py-2 bg-[#5DCAA5] text-black font-semibold text-sm rounded-lg hover:bg-[#0F8A8A] hover:text-white transition-colors">Explore Enterprise &rarr;</a>
        </section>
      </div>
    </div>
  );
}
