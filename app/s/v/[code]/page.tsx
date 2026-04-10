'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui';

/**
 * /s/v/[code] — Video short link resolver
 * Fetches the videoId from CF Worker via /api/video/share?code=xxx
 * Then redirects to /s/video/{videoId}
 */
export default function VideoShortLinkPage() {
  const params = useParams();
  const code = params.code as string;
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!code) return;

    (async () => {
      try {
        const res = await fetch(`/api/video/share?code=${encodeURIComponent(code)}`);
        if (!res.ok) {
          setError(true);
          return;
        }
        const data = await res.json();
        if (data.videoId) {
          router.replace(`/s/video/${data.videoId}`);
        } else {
          setError(true);
        }
      } catch {
        setError(true);
      }
    })();
  }, [code, router]);

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-center p-8">
        <div>
          <div className="text-4xl mb-4">🎬</div>
          <h2 className="text-xl font-bold text-white mb-2">Link Not Found</h2>
          <p className="text-gray-500 text-sm">
            This short link may have expired or the code is invalid.
          </p>
          <div className="mt-4">
            <Button size="sm" color="link-color" href="/video">
              ← Back to BOSS Videos
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-gray-600 border-t-[#6B5CE7] rounded-full animate-spin" />
        <p className="text-gray-500 text-xs">Loading video...</p>
      </div>
    </div>
  );
}
