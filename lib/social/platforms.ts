export interface Platform {
  id: string;
  name: string;
  color: string;
  icon: string;
  maxLength: number;
  supportsVideo: boolean;
  supportsImage: boolean;
  composioTool: string;
  description: string;
  handle?: string;
}

export const PLATFORMS: Platform[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    color: '#0A66C2',
    icon: '💼',
    maxLength: 3000,
    supportsVideo: true,
    supportsImage: true,
    composioTool: 'linkedin.createPost',
    description: 'Professional network',
  },
  {
    id: 'x',
    name: 'X / Twitter',
    color: '#000000',
    icon: '𝕏',
    maxLength: 280,
    supportsVideo: true,
    supportsImage: true,
    composioTool: 'twitter.createTweet',
    description: 'Microblogging',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    color: '#1877F2',
    icon: '📘',
    maxLength: 63206,
    supportsVideo: true,
    supportsImage: true,
    composioTool: 'facebook.createPost',
    description: 'Social network',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    color: '#E4405F',
    icon: '📷',
    maxLength: 2200,
    supportsVideo: true,
    supportsImage: true,
    composioTool: 'instagram.createPost',
    description: 'Visual network',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    color: '#000000',
    icon: '🎵',
    maxLength: 150,
    supportsVideo: true,
    supportsImage: false,
    composioTool: 'tiktok.uploadVideo',
    description: 'Short video',
  },
  {
    id: 'youtube',
    name: 'YouTube Shorts',
    color: '#FF0000',
    icon: '📺',
    maxLength: 100,
    supportsVideo: true,
    supportsImage: false,
    composioTool: 'youtube.uploadShort',
    description: 'Video platform',
  },
];

export type PlatformId = 'linkedin' | 'x' | 'facebook' | 'instagram' | 'tiktok' | 'youtube';

export function getPlatform(id: string): Platform | undefined {
  return PLATFORMS.find((p) => p.id === id);
}

export function truncateForPlatform(content: string, platformId: string): string {
  const platform = getPlatform(platformId);
  if (!platform) return content;
  if (content.length <= platform.maxLength) return content;
  return content.slice(0, platform.maxLength - 3) + '...';
}
