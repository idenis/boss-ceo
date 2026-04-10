'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Input, Textarea, BadgeWithDot } from '@/components/ui';
import { SearchMd } from '@untitledui/icons';

/* ── FAQ Data ─────────────────────────────────────────────── */
const faqs: { cat: string; items: { q: string; a: string }[] }[] = [
  {
    cat: 'Getting Started',
    items: [
      { q: 'What is BOSS.ceo?', a: 'BOSS.ceo is a free suite of AI-powered business tools by Cintrico. It includes 17+ tools for documents, research, domains, code, prompt engineering, and more — all in one place with no credit card required.' },
      { q: 'Do I need an account?', a: 'Most tools work without an account. Sign in with Google to unlock saving, sharing, API key management, and cloud storage features.' },
      { q: 'Is BOSS.ceo free?', a: 'Yes. BOSS.ceo is free for individual use with a daily request limit. For unlimited usage, team features, and 70+ studios, upgrade to BOSS Enterprise on Cintrico.' },
      { q: 'How do I get started?', a: 'Visit boss.ceo and pick any tool from the dock at the bottom. No setup required. For AI-powered features, go to Settings and add your API key.' },
    ],
  },
  {
    cat: 'API Keys & Authentication',
    items: [
      { q: 'How do I add my API key?', a: 'Go to Settings → API Keys → Add API Key. Select your provider (Anthropic, OpenAI, Groq, etc.), paste your key, and click "Encrypt & Save". Keys are encrypted with AES-256-GCM and never visible after saving.' },
      { q: 'Which AI providers are supported?', a: 'Currently: Anthropic (Claude), OpenAI (GPT), Groq, Together AI, and Cerebras. More providers are added regularly.' },
      { q: 'Is my API key safe?', a: 'Yes. All keys are encrypted with AES-256-GCM before storage. The raw key is never stored or visible after saving. Decryption only happens server-side at request time via our secure proxy.' },
      { q: 'How do I sign in?', a: 'Click "Account" in the top-right corner or go to Settings. Sign in with Google, or use email + password. Magic link (passwordless) login is also available.' },
    ],
  },
  {
    cat: 'Tools & Features',
    items: [
      { q: 'How does BOSS Capture work?', a: 'Capture lets you record your screen, create step-by-step guides, and generate SOPs with AI. Record mode captures video + audio, Guide mode creates annotated steps, and Generate mode uses AI to create guides from a description.' },
      { q: 'How does BOSS Office work?', a: 'BOSS Office is a full document suite for creating and editing Word documents, spreadsheets, and presentations. Files are stored in your cloud storage. Access it at boss.ceo/office or office.boss.ceo.' },
      { q: 'How does Domain Search work?', a: 'Enter a domain name to check availability across 200+ TLDs. We use RDAP protocol with DNS verification for accurate results. Price comparison shows rates from 7 registrars including Cloudflare, Porkbun, and Namecheap.' },
      { q: 'What is the Prompt Manager?', a: 'A full prompt engineering workspace with a block-based composer, variable templates, AI enhancement, version history, test lab with token tracking, and a factory for generating app/agent/workflow prompts.' },
    ],
  },
  {
    cat: 'Pricing & Plans',
    items: [
      { q: 'How much does BOSS.ceo cost?', a: 'BOSS.ceo is completely free for individual use. You get 50 AI requests per day, access to all 17+ tools, and cloud storage. For unlimited usage, bring your own API key (BYOK) at no extra cost — you only pay your provider directly.' },
      { q: 'What are the Enterprise pricing plans?', a: 'BOSS Enterprise on Cintrico offers flexible pricing based on team size and usage. Plans start at a competitive rate for startups and scale for large organizations. Contact our sales team at sales@cintrico.com or visit cintrico.com/pricing for current rates and custom quotes.' },
      { q: 'Is there a free trial for Enterprise?', a: 'Yes. All Enterprise features are available for a 14-day free trial — no credit card required. Your BOSS.ceo data, API keys, and settings transfer seamlessly. Start your trial at cintrico.com.' },
      { q: 'What payment methods do you accept?', a: 'We accept all major credit cards (Visa, Mastercard, Amex), ACH/wire transfer for annual plans, and invoicing for Enterprise accounts. Contact billing@cintrico.com for payment questions.' },
      { q: 'Can I cancel anytime?', a: 'Yes. Monthly plans can be cancelled at any time with no penalty. Annual plans can be cancelled with a prorated refund for unused months. Your data remains accessible on the free tier after cancellation.' },
      { q: 'Do you offer discounts for startups or nonprofits?', a: 'Yes. We offer 50% off for verified startups (under 2 years, under $1M ARR) and 30% off for registered nonprofits. Contact sales@cintrico.com with your organization details.' },
      { q: 'What\'s included in the free tier vs Enterprise?', a: 'Free tier: 17+ tools, 50 AI requests/day, BYOK unlimited, cloud storage, sharing. Enterprise: Everything in free + 70 studios, 38 AI agents, persistent memory, managed API keys, team workspaces, SSO/SAML, priority support, custom integrations, SLA guarantee, and dedicated account manager.' },
    ],
  },
  {
    cat: 'Demos & Sales',
    items: [
      { q: 'Can I get a demo of BOSS Enterprise?', a: 'Absolutely. We offer live 30-minute demos tailored to your use case. Book a demo at cintrico.com/demo or email sales@cintrico.com with your preferred time. We\'ll walk you through the 70 studios, 38 agents, and how they apply to your business.' },
      { q: 'How do I talk to the sales team?', a: 'Reach our sales team at sales@cintrico.com, or book a call directly at cintrico.com/demo. For urgent inquiries, you can also use the contact form on this page. Response time is typically under 4 hours during business hours.' },
      { q: 'Can I try Enterprise features before committing?', a: 'Yes. Start a 14-day free trial at cintrico.com — no credit card needed. You\'ll get full access to all 70 studios, 38 agents, and Enterprise features. Your existing BOSS.ceo account and data transfer automatically.' },
      { q: 'Do you offer custom solutions for large teams?', a: 'Yes. For teams of 50+, we offer custom Enterprise agreements with dedicated infrastructure, custom agent training, SLA guarantees, on-premise deployment options, and a dedicated success manager. Contact enterprise@cintrico.com.' },
      { q: 'What industries do you serve?', a: 'BOSS Enterprise serves teams across SaaS, fintech, healthcare, legal, real estate, e-commerce, consulting, and agencies. Our 70 studios and 38 agents cover web development, mobile, data, workflows, code generation, and more. Contact sales@cintrico.com to discuss your specific industry needs.' },
      { q: 'How long does onboarding take?', a: 'Self-serve: instant — sign up and start using all features immediately. Managed onboarding for Enterprise: 1-2 weeks including team setup, SSO configuration, custom agent training, and workflow migration. Your success manager handles everything.' },
      { q: 'Do you have case studies or references?', a: 'Yes. We have case studies across multiple industries showing ROI, time savings, and productivity gains. Contact sales@cintrico.com for relevant case studies for your use case, or visit cintrico.com/customers.' },
      { q: 'What makes BOSS different from v0, Lovable, or Bolt?', a: 'BOSS is the only platform with a full 33-agent, 7-studio pipeline. While v0/Lovable/Bolt generate code from prompts, BOSS adds brand discovery, competitive intelligence, copy strategy, SEO planning, WCAG compliance, and multi-agent review — all before a single line of code is written. The result: production-ready sites, not prototypes.' },
    ],
  },
  {
    cat: 'Enterprise & Billing',
    items: [
      { q: 'What is BOSS Enterprise?', a: 'BOSS Enterprise on Cintrico gives you 70 studios, 38 AI agents, persistent memory, managed API keys, team collaboration, and priority support. It\'s designed for businesses that need production-grade AI tooling.' },
      { q: 'How do I upgrade from free to Enterprise?', a: 'Visit cintrico.com and click "Start Free Trial". Your BOSS.ceo account, API keys, projects, and data seamlessly transfer — no re-setup needed. The upgrade takes less than 60 seconds.' },
      { q: 'What\'s the free tier limit?', a: '50 AI requests per day on the free tier. Bring your own API key (BYOK) for unlimited usage at no extra cost. Enterprise plans remove all limits and add managed API keys so your team doesn\'t need individual keys.' },
      { q: 'Do you offer annual billing?', a: 'Yes. Annual plans come with 2 months free (save ~17%). Contact sales@cintrico.com for annual pricing or to switch from monthly to annual.' },
      { q: 'How does team billing work?', a: 'Enterprise plans are billed per workspace, not per seat. Add unlimited team members to your workspace. Usage is tracked at the workspace level with configurable per-user limits if needed.' },
      { q: 'Can I get an invoice for my company?', a: 'Yes. Enterprise plans include invoicing with NET-30 terms. Contact billing@cintrico.com with your company details and we\'ll set up invoiced billing.' },
      { q: 'What happens to my data if I downgrade?', a: 'Your data stays intact. You\'ll retain access to the free tier tools and your existing files. Enterprise-only features (studios, agents, team workspaces) become read-only. You can export all data at any time.' },
    ],
  },
  {
    cat: 'Troubleshooting',
    items: [
      { q: 'My API key isn\'t working', a: 'Verify the key is for the correct provider (e.g., Anthropic key for Claude, not OpenAI). Check that the key is active in your provider dashboard. Try removing and re-adding the key in Settings.' },
      { q: 'Sign-in is redirecting to the wrong page', a: 'Clear your browser cookies for boss.ceo and try again. If using a custom domain, ensure the redirect URL is configured correctly in Settings.' },
      { q: 'Domain search shows incorrect results', a: 'Domain availability uses RDAP + DNS verification. Some results may be cached. Use the manual override buttons (✓/✗) to correct results, and check WHOIS for authoritative data.' },
      { q: 'BOSS Office isn\'t loading', a: 'The document server may be warming up (cold start takes ~30 seconds). Refresh the page and wait. If the issue persists, try opening the editor in a new tab via the direct link.' },
    ],
  },
];

/* ── Status Data ──────────────────────────────────────────── */
const services = [
  { name: 'BOSS.ceo (Web App)', status: 'operational' as const },
  { name: 'BOSS Office (Document Server)', status: 'operational' as const },
  { name: 'Authentication & API Proxy', status: 'operational' as const },
  { name: 'Cloud Storage', status: 'operational' as const },
  { name: 'AI Request Proxy', status: 'operational' as const },
];

const statusColors = { operational: '#059669', degraded: '#D97706', down: '#DC2626' };
const statusLabels = { operational: 'Operational', degraded: 'Degraded', down: 'Down' };

export default function SupportPage() {
  const [search, setSearch] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(false);

  const filteredFaqs = faqs.map(cat => ({
    ...cat,
    items: cat.items.filter(i =>
      !search || i.q.toLowerCase().includes(search.toLowerCase()) || i.a.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter(cat => cat.items.length > 0);

  const allOperational = services.every(s => s.status === 'operational');

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    // In production, send to API/email
    const mailto = `mailto:support@cintrico.com?subject=${encodeURIComponent(contactForm.subject)}&body=${encodeURIComponent(`From: ${contactForm.name} (${contactForm.email})\n\n${contactForm.message}`)}`;
    window.open(mailto);
    setSent(true);
    setTimeout(() => setSent(false), 3000);
  };

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/95 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <a href="https://boss.ceo" className="flex items-center gap-1.5">
              <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-5" />
            </a>
            <div className="w-px h-4 bg-gray-200" />
            <span className="text-xs font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
            <span className="text-gray-300 text-xs">/</span>
            <span className="text-xs font-semibold text-gray-500">Support</span>
          </div>
          <div className="flex items-center gap-2">
            <a href="https://boss.ceo" className="text-[11px] font-semibold text-gray-400 hover:text-gray-700 px-2 py-1 rounded-md hover:bg-gray-50 transition-colors">Back to BOSS</a>
            <a href="https://cintrico.com" className="text-[11px] font-semibold text-white bg-[#5DCAA5] hover:bg-[#0F8A8A] px-3 py-1 rounded-full transition-colors">Enterprise</a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <div className="bg-gradient-to-b from-white to-[#FAFAF8] border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 py-12 text-center">
          <div className="inline-flex mb-4">
            <BadgeWithDot color={allOperational ? 'success' : 'warning'} size="md">
              {allOperational ? 'All Systems Operational' : 'Some Services Degraded'}
            </BadgeWithDot>
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-3">How can we help?</h1>
          <p className="text-gray-500 text-[15px] mb-6 max-w-md mx-auto">Search our knowledge base or browse topics below.</p>
          <div className="max-w-lg mx-auto">
            <Input
              size="lg"
              icon={SearchMd}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search help articles..."
            />
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Quick Links */}
        {!search && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10">
            {[
              { icon: '🚀', label: 'Getting Started', href: '#getting-started' },
              { icon: '💰', label: 'Pricing & Plans', href: '#pricing-plans' },
              { icon: '🎯', label: 'Demos & Sales', href: '#demos-sales' },
              { icon: '📧', label: 'Contact Us', href: '#contact' },
            ].map(link => (
              <a key={link.label} href={link.href}
                className="bg-white border border-gray-200 rounded-xl p-4 text-center hover:border-[#5DCAA5] hover:shadow-sm transition-all group"
                style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                <div className="text-2xl mb-2">{link.icon}</div>
                <div className="text-sm font-semibold text-gray-700 group-hover:text-[#0F8A8A] transition-colors">{link.label}</div>
              </a>
            ))}
          </div>
        )}

        {/* FAQ Sections */}
        <div className="space-y-8 mb-12">
          {filteredFaqs.map(cat => (
            <div key={cat.cat} id={cat.cat.toLowerCase().replace(/\s+/g, '-')}>
              <h2 className="text-lg font-bold tracking-tight mb-3 flex items-center gap-2">
                {cat.cat}
                <span className="text-xs font-normal text-gray-400">{cat.items.length} articles</span>
              </h2>
              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden divide-y divide-gray-100">
                {cat.items.map(item => {
                  const key = `${cat.cat}-${item.q}`;
                  const isOpen = openFaq === key;
                  return (
                    <div key={key}>
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : key)}
                        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50/50 transition-colors">
                        <span className="text-[14px] font-semibold text-gray-800 pr-4">{item.q}</span>
                        <span className="text-gray-300 text-lg shrink-0 transition-transform" style={{ transform: isOpen ? 'rotate(45deg)' : 'none' }}>+</span>
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 -mt-1" style={{ animation: 'fadeUp 0.2s var(--ease-out)' }}>
                          <p className="text-[13px] text-gray-600 leading-relaxed">{item.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {filteredFaqs.length === 0 && search && (
            <div className="text-center py-12 text-gray-400">
              <div className="text-4xl mb-3">🔍</div>
              <div className="text-sm font-medium">No results for &ldquo;{search}&rdquo;</div>
              <div className="text-xs mt-1">Try different keywords or <a href="#contact" className="text-[#5DCAA5]">contact us</a>.</div>
            </div>
          )}
        </div>

        {/* System Status */}
        <div className="mb-12" id="status">
          <h2 className="text-lg font-bold tracking-tight mb-3">System Status</h2>
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            {services.map((svc, i) => (
              <div key={svc.name} className="flex items-center justify-between px-5 py-3 border-b border-gray-100 last:border-0">
                <span className="text-[13px] font-medium text-gray-700">{svc.name}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold" style={{ color: statusColors[svc.status] }}>{statusLabels[svc.status]}</span>
                  <span className="w-2 h-2 rounded-full" style={{ background: statusColors[svc.status] }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact */}
        <div className="mb-12" id="contact">
          <h2 className="text-lg font-bold tracking-tight mb-3">Contact Support</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {/* Contact Options */}
            <div className="space-y-3">
              <a href="mailto:support@cintrico.com"
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-[#5DCAA5] transition-colors">
                <span className="text-xl">📧</span>
                <div>
                  <div className="text-sm font-semibold">Email Support</div>
                  <div className="text-xs text-gray-400">support@cintrico.com</div>
                </div>
              </a>
              <a href="https://github.com/anthropics/claude-code/issues" target="_blank" rel="noopener"
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-[#5DCAA5] transition-colors">
                <span className="text-xl">🐛</span>
                <div>
                  <div className="text-sm font-semibold">Report a Bug</div>
                  <div className="text-xs text-gray-400">Open an issue on GitHub</div>
                </div>
              </a>
              <a href="https://cintrico.com" target="_blank" rel="noopener"
                className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4 hover:border-[#5DCAA5] transition-colors">
                <span className="text-xl">🏢</span>
                <div>
                  <div className="text-sm font-semibold">Enterprise Support</div>
                  <div className="text-xs text-gray-400">Priority support for Cintrico Enterprise customers</div>
                </div>
              </a>
              <div className="text-xs text-gray-400 px-1">
                Response time: Free tier — 48 hours · Enterprise — 4 hours
              </div>
            </div>

            {/* Contact Form */}
            <form onSubmit={handleContact} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
              <div className="text-sm font-semibold mb-1">Send a Message</div>
              <Input
                isRequired
                value={contactForm.name}
                onChange={e => setContactForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Your name"
              />
              <Input
                isRequired
                type="email"
                value={contactForm.email}
                onChange={e => setContactForm(p => ({ ...p, email: e.target.value }))}
                placeholder="Email address"
              />
              <Input
                isRequired
                value={contactForm.subject}
                onChange={e => setContactForm(p => ({ ...p, subject: e.target.value }))}
                placeholder="Subject"
              />
              <Textarea
                isRequired
                value={contactForm.message}
                onChange={e => setContactForm(p => ({ ...p, message: e.target.value }))}
                placeholder="How can we help?"
                rows={4}
              />
              <Button type="submit" size="md" color="primary-teal" className="w-full">
                {sent ? '✓ Opening email client...' : 'Send Message'}
              </Button>
            </form>
          </div>
        </div>

        {/* Useful Links */}
        <div className="mb-12">
          <h2 className="text-lg font-bold tracking-tight mb-3">Useful Links</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { icon: '📄', label: 'BOSS Office', desc: 'Documents & Spreadsheets', href: 'https://boss.ceo/office' },
              { icon: '📷', label: 'BOSS Capture', desc: 'Screen Recording & SOPs', href: 'https://boss.ceo/capture' },
              { icon: '🌐', label: 'Domain Search', desc: 'Check 200+ TLDs', href: 'https://boss.ceo/domains' },
              { icon: '🧱', label: 'Prompt Manager', desc: 'Build & Test Prompts', href: 'https://boss.ceo/prompts' },
              { icon: '⚙️', label: 'Settings', desc: 'API Keys & Profile', href: 'https://boss.ceo/settings' },
              { icon: '🏢', label: 'Cintrico Enterprise', desc: '70 Studios, 38 Agents', href: 'https://cintrico.com' },
            ].map(link => (
              <a key={link.label} href={link.href} target={link.href.startsWith('http') ? '_blank' : undefined} rel="noopener"
                className="bg-white border border-gray-200 rounded-xl px-4 py-3 hover:border-[#5DCAA5] transition-colors">
                <div className="flex items-center gap-2 mb-1">
                  <span>{link.icon}</span>
                  <span className="text-sm font-semibold">{link.label}</span>
                </div>
                <div className="text-[11px] text-gray-400">{link.desc}</div>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between text-[11px] text-gray-400">
          <div className="flex items-center gap-1.5">
            <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-3" />
            <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-2.5 opacity-60 hidden sm:block" />
          </div>
          <div className="flex gap-2 items-center">
            <a href="https://cintrico.com/privacy" className="hover:text-gray-600 transition-colors">Privacy</a>
            <span className="text-gray-200">|</span>
            <a href="https://cintrico.com/terms" className="hover:text-gray-600 transition-colors">Terms</a>
            <span className="text-gray-200">|</span>
            <span>&copy; 2026 Cintrico</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
