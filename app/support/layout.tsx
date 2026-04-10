import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'BOSS Support — Help Center',
  description: 'Get help with BOSS.ceo tools, API keys, billing, and more.',
};

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
