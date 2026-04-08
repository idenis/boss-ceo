'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [useCase, setUseCase] = useState('');
  const [anthropicKey, setAnthropicKey] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { router.push('/'); return; }
      setName(session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || '');
      const { data: profile } = await supabase.from('boss_profiles').select('onboarding_complete').eq('user_id', session.user.id).single();
      if (profile?.onboarding_complete) router.push('/');
    })();
  }, [router]);

  const finish = async () => {
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await supabase.from('boss_profiles').upsert({
      user_id: session.user.id, display_name: name || 'User', company: company || null,
      role: role || null, use_case: useCase || null, onboarding_complete: true,
    }, { onConflict: 'user_id' });

    if (anthropicKey.trim()) {
      await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + '/functions/v1/boss-proxy/keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ provider: 'anthropic', api_key: anthropicKey.trim() }),
      });
    }
    router.push('/');
  };

  const input = 'w-full px-3.5 py-2.5 bg-[#FAFAF8] border border-gray-200 rounded-lg text-[#1a1a1a] outline-none focus:border-[#5DCAA5] text-sm';
  const select = input + ' appearance-none cursor-pointer';

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#1a1a1a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 mb-6">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-9 spin-slow" />
          <span className="text-lg font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
        </div>

        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? 'bg-[#5DCAA5]' : 'bg-gray-200'}`} />
          ))}
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-8">
          {step === 1 && (
            <>
              <h2 className="text-xl font-bold tracking-tight mb-1">Welcome to BOSS</h2>
              <p className="text-sm text-gray-500 mb-6">Quick setup — 30 seconds.</p>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5 block">Display Name</label>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5 mt-3 block">Company (optional)</label>
              <input className={input} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Cintrico" />
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-1.5 mt-3 block">Role</label>
              <select className={select} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Select...</option>
                <option value="founder">Founder / CEO</option>
                <option value="developer">Developer</option>
                <option value="designer">Designer</option>
                <option value="product">Product Manager</option>
                <option value="marketing">Marketing</option>
                <option value="student">Student</option>
                <option value="other">Other</option>
              </select>
              <button onClick={() => setStep(2)} className="w-full mt-6 py-2.5 rounded-lg bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] transition-colors">Continue</button>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-xl font-bold tracking-tight mb-1">How will you use BOSS?</h2>
              <p className="text-sm text-gray-500 mb-6">Helps us personalize your experience.</p>
              <select className={select} value={useCase} onChange={(e) => setUseCase(e.target.value)}>
                <option value="">Select...</option>
                <option value="build-websites">Build websites and apps</option>
                <option value="research">AI-powered research</option>
                <option value="content">Content creation</option>
                <option value="business-ops">Business operations</option>
                <option value="diagrams">Diagrams and whiteboards</option>
                <option value="all">All of the above</option>
                <option value="exploring">Just exploring</option>
              </select>
              <div className="flex gap-2 mt-6">
                <button onClick={() => setStep(1)} className="px-6 py-2.5 rounded-lg border border-gray-200 text-gray-500 text-sm">Back</button>
                <button onClick={() => setStep(3)} className="flex-1 py-2.5 rounded-lg bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] transition-colors">Continue</button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-xl font-bold tracking-tight mb-1">Add Your API Key</h2>
              <p className="text-sm text-gray-500 mb-6">Encrypted with AES-256. Never visible again after saving.</p>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-3">
                <div className="text-[13px] font-semibold mb-2 flex items-center gap-1.5">Anthropic (Claude) <span className="text-[10px] bg-[#5DCAA5]/10 text-[#5DCAA5] px-2 py-0.5 rounded-full font-semibold">recommended</span></div>
                <input type="password" className={input + ' font-mono text-[13px]'} value={anthropicKey} onChange={(e) => setAnthropicKey(e.target.value)} placeholder="sk-ant-api03-..." />
                <p className="text-[11px] text-gray-400 mt-1.5">Get yours at console.anthropic.com</p>
              </div>
              <div className="flex gap-2 mt-6">
                <button onClick={() => setStep(2)} className="px-6 py-2.5 rounded-lg border border-gray-200 text-gray-500 text-sm">Back</button>
                <button onClick={finish} className="px-4 py-2.5 rounded-lg border border-gray-200 text-gray-500 text-sm">Skip</button>
                <button onClick={finish} disabled={saving} className="flex-1 py-2.5 rounded-lg bg-[#5DCAA5] text-white font-semibold text-sm hover:bg-[#0F8A8A] transition-colors disabled:opacity-50">
                  {saving ? 'Saving...' : 'Save & Start'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
