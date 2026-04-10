// Server component — provides Open Graph meta tags for social sharing previews,
// then delegates all interactive rendering to SharedVideoClient.

import type { Metadata } from 'next';
import SharedVideoClient from './SharedVideoClient';

const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://boss.ceo';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const res = await fetch(`${MEDIA_WORKER}/get/${id}`, { next: { revalidate: 300 } });
    if (!res.ok) throw new Error('not found');
    const video = await res.json();

    const composition = video?.data?.composition;
    const title = video?.title ?? 'Shared Video';
    const narration = composition?.narrationScript ?? '';
    const description = narration.length > 0
      ? narration.slice(0, 160) + (narration.length > 160 ? '…' : '')
      : `Watch "${title}" — created with BOSS Videos`;
    const sceneCount = composition?.scenes?.length ?? 0;
    const duration = composition?.totalDuration ?? 0;
    const canonicalUrl = `${BASE_URL}/s/video/${id}`;

    return {
      title: `${title} — BOSS Videos`,
      description,
      openGraph: {
        title,
        description,
        type: 'video.other',
        url: canonicalUrl,
        siteName: 'BOSS Videos',
        images: [
          {
            url: `${BASE_URL}/api/video/og-image?id=${id}`,
            width: 1280,
            height: 720,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [`${BASE_URL}/api/video/og-image?id=${id}`],
      },
      other: {
        'og:video': `${BASE_URL}/s/video/${id}`,
        'og:video:type': 'text/html',
        'og:video:width': '1280',
        'og:video:height': '720',
        'video:duration': String(Math.round(duration)),
        'video:release_date': video?.createdAt ?? new Date().toISOString(),
        'video:tag': `${sceneCount} scenes`,
      },
    };
  } catch {
    return {
      title: 'BOSS Videos — Shared Video',
      description: 'Watch this video created with BOSS Videos by Cintrico.',
      openGraph: {
        title: 'BOSS Videos',
        description: 'Watch this video created with BOSS Videos by Cintrico.',
        type: 'video.other',
        url: `${BASE_URL}/s/video/${id}`,
        siteName: 'BOSS Videos',
      },
    };
  }
}

export default async function SharedVideoPage({ params }: Props) {
  const { id } = await params;
  return <SharedVideoClient videoId={id} />;
}
