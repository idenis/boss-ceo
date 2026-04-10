'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge, BadgeWithDot } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { FeaturedIcon } from '@/components/ui/featured-icon';
import {
  Key01,
  BarChart01,
  User01,
  Plus,
  Trash01,
  LogOut01,
  Edit01,
  ArrowLeft,
  ZapFast,
} from '@untitledui/icons';

// LogOut01 might not exist — use a fallback
function SignOutIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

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
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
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
    const origin = typeof window !== 'undefined' && window.location.hostname.includes('localhost')
      ? window.location.origin
      : 'https://boss.ceo';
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

  // ── Not signed in — show auth ─────────────────────────────────────────────
  if (!session) {
    return (
      <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          {/* Brand */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-10 spin-slow" />
            <span className="font-bold text-lg tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
          </div>

          {/* Auth card */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6">
            <h2 className="text-xl font-bold tracking-tight mb-1 text-center">Sign in</h2>
            <p className="text-sm text-gray-500 mb-5 text-center">Access your settings and API keys.</p>

            {/* OAuth buttons */}
            <div className="flex gap-2 mb-4">
              <Button
                color="secondary"
                size="sm"
                className="flex-1"
                onClick={() => signInWith('google')}
              >
                Google
              </Button>
              <Button color="secondary" size="sm" className="flex-1 opacity-40 cursor-not-allowed" isDisabled>
                GitHub
              </Button>
              <Button color="secondary" size="sm" className="flex-1 opacity-40 cursor-not-allowed" isDisabled>
                Microsoft
              </Button>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 mb-4 text-xs text-gray-400">
              <div className="flex-1 h-px bg-gray-200" />
              or
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Email form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                signInWithEmail(emailInput, passwordInput);
              }}
              className="space-y-3"
            >
              <Input
                type="email"
                placeholder="you@company.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                size="md"
              />
              <Input
                type="password"
                placeholder="Password (optional — leave blank for magic link)"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                size="md"
              />
              <Button type="submit" color="primary-teal" size="md" className="w-full">
                Sign in
              </Button>
            </form>
          </div>

          <p className="text-center text-[11px] text-gray-400 mt-4">
            <Link href="/" className="text-[#0F8A8A]">&larr; Back to Home</Link>
          </p>
        </div>
      </div>
    );
  }

  const usagePct = Math.min((usage.used / usage.limit) * 100, 100);
  const displayName = profile?.display_name || session?.user?.email?.split('@')[0] || 'U';
  const initial = displayName[0].toUpperCase();

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      {/* ── Header ───────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 md:px-8 py-4 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-6 spin-slow" />
          <span className="font-bold text-[15px] tracking-tight">
            BOSS<span className="text-[#5DCAA5]">.ceo</span>
            <span className="text-gray-400 font-normal"> / Settings</span>
          </span>
        </div>
        <Button href="/" color="tertiary" size="sm" iconLeading={ArrowLeft}>
          Back
        </Button>
      </header>

      <div className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold tracking-tight mb-1">Settings</h1>
        <p className="text-sm text-gray-500 mb-8">Manage your API keys, profile, and usage.</p>

        {/* ── API Keys section ──────────────────────────── */}
        <section className="mb-8">
          <div className="flex items-center gap-2.5 mb-1">
            <FeaturedIcon icon={Key01} color="brand" size="sm" theme="light" />
            <h3 className="text-[15px] font-semibold">API Keys</h3>
          </div>
          <p className="text-[11px] text-gray-400 mb-4 ml-10">AES-256-GCM encrypted. Raw keys never visible after saving.</p>

          {keys.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-400 bg-white border border-gray-200 rounded-xl">
              No API keys yet.
            </div>
          ) : (
            <div className="space-y-2 mb-3">
              {keys.map((k) => (
                <div key={k.id} className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-semibold">{k.provider}</div>
                      <BadgeWithDot color="success" size="sm">active</BadgeWithDot>
                    </div>
                    <div className="font-mono text-xs text-gray-400 mt-0.5">{k.key_hint}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-[11px] text-gray-400 text-right">{k.usage_count || 0} uses</div>
                    <Button
                      color="destructive-tertiary"
                      size="xs"
                      iconLeading={Trash01}
                      onClick={() => deleteKey(k.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {showAdd ? (
            <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
              <Select
                value={newProvider}
                onChange={(e) => setNewProvider(e.target.value)}
                size="md"
              >
                <option value="">Select provider...</option>
                <option value="anthropic">Anthropic (Claude)</option>
                <option value="openai">OpenAI (GPT)</option>
                <option value="groq">Groq</option>
                <option value="together">Together AI</option>
                <option value="cerebras">Cerebras</option>
              </Select>
              <Input
                type="password"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                placeholder="Paste your API key..."
                inputClassName="font-mono"
                size="md"
              />
              <div className="flex gap-2 justify-end">
                <Button color="secondary" size="sm" onClick={() => setShowAdd(false)}>
                  Cancel
                </Button>
                <Button color="primary-teal" size="sm" onClick={addKey}>
                  Encrypt &amp; Save
                </Button>
              </div>
            </div>
          ) : (
            <Button
              color="secondary"
              size="md"
              iconLeading={Plus}
              onClick={() => setShowAdd(true)}
              className="w-full border-dashed"
            >
              Add API Key
            </Button>
          )}
        </section>

        {/* ── Usage section ─────────────────────────────── */}
        <section className="mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            <FeaturedIcon icon={BarChart01} color="teal" size="sm" theme="light" />
            <h3 className="text-[15px] font-semibold">Today&apos;s Usage</h3>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Requests today</span>
              <BadgeWithDot
                color={usagePct > 80 ? 'warning' : 'success'}
                size="sm"
              >
                {usage.used} / {usage.limit}
              </BadgeWithDot>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5DCAA5] rounded-full transition-all duration-500"
                style={{ width: `${usagePct}%` }}
              />
            </div>
            <div className="text-xs text-gray-400 mt-2">Free tier — resets daily at midnight UTC</div>
          </div>
        </section>

        {/* ── Profile section ────────────────────────────── */}
        <section className="mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            <FeaturedIcon icon={User01} color="gray" size="sm" theme="light" />
            <h3 className="text-[15px] font-semibold">Profile</h3>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <Avatar
                initials={initial}
                size="lg"
                status="online"
              />
              <div>
                <div className="font-semibold">{displayName}</div>
                <div className="text-xs text-gray-400">{session?.user?.email || '...'}</div>
                <BadgeWithDot color="teal" size="sm" className="mt-1">Free Plan</BadgeWithDot>
              </div>
            </div>
            <div className="flex gap-2">
              <Button href="/onboarding" color="secondary" size="sm" iconLeading={Edit01}>
                Edit Profile
              </Button>
              <Button
                color="destructive-secondary"
                size="sm"
                iconLeading={SignOutIcon}
                onClick={signOut}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </section>

        {/* ── Enterprise CTA ─────────────────────────────── */}
        <section className="bg-gradient-to-br from-[#5DCAA5]/5 to-[#6B5CE7]/5 border border-gray-200 rounded-xl p-6 text-center">
          <div className="flex justify-center mb-3">
            <FeaturedIcon icon={ZapFast} color="teal" size="md" theme="dark" />
          </div>
          <h3 className="font-semibold mb-2">Need more power?</h3>
          <p className="text-[13px] text-gray-500 mb-4">
            BOSS Enterprise gives you 70 studios, 38 agents, persistent memory, and managed API keys.
          </p>
          <Button href="https://cintrico.com" color="primary-teal" size="md">
            Explore Enterprise &rarr;
          </Button>
        </section>
      </div>
    </div>
  );
}
