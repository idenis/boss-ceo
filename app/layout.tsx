import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BOSS.ceo — Free AI Tools by Cintrico',
  description: 'Free AI-powered tools. Diagramming, research, domain search, and more. No credit card.',
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="%235DCAA5"/><text x="16" y="22" text-anchor="middle" fill="white" font-size="16" font-weight="bold">B</text></svg>',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#FAFAF8] text-[#1a1a1a] min-h-screen">
        {children}
      </body>
    </html>
  );
}
