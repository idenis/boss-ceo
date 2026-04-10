/**
 * BOSS Social — Composio Integration Stub
 *
 * Composio provides OAuth-based social media posting via pre-built tools.
 * To enable real posting:
 *   1. Sign up at https://composio.dev
 *   2. Get your API key from the Composio dashboard
 *   3. Add COMPOSIO_API_KEY to your .env.local
 *   4. Add COMPOSIO_ENTITY_ID (your workspace/user entity ID)
 *   5. Connect each platform via the /social "Connect Platforms" tab
 *
 * Composio handles OAuth token refresh, rate limits, and platform API changes.
 * Supported tools: linkedin.createPost, twitter.createTweet, facebook.createPost,
 *   instagram.createPost, tiktok.uploadVideo, youtube.uploadShort
 */

export interface PostPayload {
  content: string;
  mediaUrl?: string;
  platforms: string[];
  scheduleAt?: string;
}

export interface PostResult {
  platform: string;
  success: boolean;
  postId?: string;
  url?: string;
  error?: string;
}

const COMPOSIO_KEY = process.env.COMPOSIO_API_KEY;
const COMPOSIO_BASE = 'https://backend.composio.dev/api/v1';

/**
 * Post to a single platform via Composio.
 * Returns a stub result when COMPOSIO_API_KEY is not configured.
 */
async function postViaCom(tool: string, params: Record<string, string>): Promise<{ data: any; error?: string }> {
  if (!COMPOSIO_KEY) {
    return {
      data: null,
      error: 'Composio API key not configured. Add COMPOSIO_API_KEY to your environment variables.',
    };
  }

  const res = await fetch(`${COMPOSIO_BASE}/actions/${tool}/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': COMPOSIO_KEY,
    },
    body: JSON.stringify({ input: params }),
  });

  if (!res.ok) {
    const err = await res.text();
    return { data: null, error: err };
  }

  const data = await res.json();
  return { data };
}

export async function postToLinkedIn(content: string, mediaUrl?: string): Promise<PostResult> {
  const { data, error } = await postViaCom('linkedin_create_share_linked_in_post', {
    text: content,
    ...(mediaUrl ? { media_url: mediaUrl } : {}),
  });

  if (error) return { platform: 'linkedin', success: false, error };
  return { platform: 'linkedin', success: true, postId: data?.postId || data?.id };
}

export async function postToX(content: string, mediaUrl?: string): Promise<PostResult> {
  if (content.length > 280) {
    content = content.slice(0, 277) + '...';
  }
  const { data, error } = await postViaCom('twitter_create_tweet', {
    text: content,
    ...(mediaUrl ? { media_url: mediaUrl } : {}),
  });

  if (error) return { platform: 'x', success: false, error };
  return { platform: 'x', success: true, postId: data?.id, url: data?.url };
}

export async function postToFacebook(content: string, mediaUrl?: string): Promise<PostResult> {
  const { data, error } = await postViaCom('facebook_post_message', {
    message: content,
    ...(mediaUrl ? { link: mediaUrl } : {}),
  });

  if (error) return { platform: 'facebook', success: false, error };
  return { platform: 'facebook', success: true, postId: data?.id };
}

export async function postToInstagram(content: string, mediaUrl?: string): Promise<PostResult> {
  if (!mediaUrl) {
    return { platform: 'instagram', success: false, error: 'Instagram requires media (image or video).' };
  }
  const { data, error } = await postViaCom('instagram_basic_display_api_get_user_media', {
    caption: content,
    media_url: mediaUrl,
  });

  if (error) return { platform: 'instagram', success: false, error };
  return { platform: 'instagram', success: true, postId: data?.id };
}

export async function postToTikTok(content: string, mediaUrl?: string): Promise<PostResult> {
  if (!mediaUrl) {
    return { platform: 'tiktok', success: false, error: 'TikTok requires a video URL.' };
  }
  const { data, error } = await postViaCom('tiktok_upload_video', {
    description: content,
    video_url: mediaUrl,
  });

  if (error) return { platform: 'tiktok', success: false, error };
  return { platform: 'tiktok', success: true, postId: data?.id };
}

export async function postToYouTube(content: string, mediaUrl?: string): Promise<PostResult> {
  if (!mediaUrl) {
    return { platform: 'youtube', success: false, error: 'YouTube Shorts requires a video URL.' };
  }
  const { data, error } = await postViaCom('youtube_upload_video', {
    title: content.slice(0, 100),
    description: content,
    video_url: mediaUrl,
  });

  if (error) return { platform: 'youtube', success: false, error };
  return { platform: 'youtube', success: true, postId: data?.id };
}

/**
 * Post to multiple platforms in parallel.
 */
export async function postToAll(payload: PostPayload): Promise<PostResult[]> {
  const jobs: Promise<PostResult>[] = payload.platforms.map((platform) => {
    switch (platform) {
      case 'linkedin': return postToLinkedIn(payload.content, payload.mediaUrl);
      case 'x': return postToX(payload.content, payload.mediaUrl);
      case 'facebook': return postToFacebook(payload.content, payload.mediaUrl);
      case 'instagram': return postToInstagram(payload.content, payload.mediaUrl);
      case 'tiktok': return postToTikTok(payload.content, payload.mediaUrl);
      case 'youtube': return postToYouTube(payload.content, payload.mediaUrl);
      default: return Promise.resolve({ platform, success: false, error: `Unknown platform: ${platform}` });
    }
  });
  return Promise.all(jobs);
}

export function isComposioConfigured(): boolean {
  return !!COMPOSIO_KEY;
}
