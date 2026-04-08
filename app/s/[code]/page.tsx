'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useParams, useRouter } from 'next/navigation';

/**
 * Universal short link redirector: /s/abc123 → appropriate viewer
 * Works for captures, prompts, or any shared boss_projects item
 */
export default function ShortLinkPage() {
  const params = useParams();
  const code = params.code as string;
  const router = useRouter();

  useEffect(() => {
    (async () => {
      // Search all shared projects for this short code
      const { data } = await supabase
        .from('boss_projects')
        .select('id, app, content')
        .eq('is_public', true)
        .limit(200);

      const match = data?.find((d: any) => d.content?.shortCode === code);
      if (match) {
        // Route based on app type
        const routes: Record<string, string> = {
          capture: `/capture/view/${match.id}`,
          prompts: `/prompts/view/${match.id}`,
        };
        router.replace(routes[match.app] || `/capture/view/${match.id}`);
      } else {
        router.replace('/');
      }
    })();
  }, [code, router]);

  return (
    <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" />
    </div>
  );
}
