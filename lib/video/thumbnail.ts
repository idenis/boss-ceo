// ─────────────────────────────────────────────────────────────
// BOSS Video · Thumbnail Generator
// Generates an SVG thumbnail from a VideoComposition.
// Used in video cards and shared pages.
// ─────────────────────────────────────────────────────────────

import type { VideoComposition } from './scene-generator';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncate(str: string, maxLen: number): string {
  if (!str) return '';
  return str.length > maxLen ? str.slice(0, maxLen - 1) + '…' : str;
}

function fmtDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface ThumbnailOptions {
  width?: number;
  height?: number;
}

/**
 * generateThumbnail — returns an SVG string representing a video thumbnail.
 * The SVG uses a dark gradient background, title, scene/duration badges,
 * and a centered play button icon.
 */
export function generateThumbnail(
  composition: VideoComposition,
  options: ThumbnailOptions = {}
): string {
  const W = options.width ?? 1280;
  const H = options.height ?? 720;

  const primaryColor = composition.style?.primaryColor ?? '#6B5CE7';
  const title = truncate(composition.title ?? 'Untitled Video', 60);
  const sceneCount = composition.scenes?.length ?? 0;
  const duration = composition.totalDuration ?? 0;
  const durationStr = fmtDuration(duration);

  // Derive a gradient accent from primary color
  // darken slightly for gradient end
  const bgGrad1 = '#0a0a0a';
  const bgGrad2 = '#111118';

  // First scene content for subtitle
  const firstScene = composition.scenes?.[0];
  const subtitle = truncate(
    firstScene?.content?.subheading ??
    firstScene?.content?.heading ??
    composition.narrationScript?.slice(0, 80) ??
    '',
    72
  );

  const playSize = Math.round(W * 0.075);
  const cx = W / 2;
  const cy = H / 2;

  // Play button triangle path (centered)
  const px = cx - playSize * 0.3;
  const py = cy - playSize * 0.5;
  const playPath = `M ${px} ${py} L ${px + playSize * 0.85} ${cy} L ${px} ${cy + playSize * 0.5} Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bgGrad1}"/>
      <stop offset="100%" stop-color="${bgGrad2}"/>
    </linearGradient>
    <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
      <stop offset="100%" stop-color="rgba(0,0,0,0.72)"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${primaryColor}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${primaryColor}" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow">
      <feGaussianBlur stdDeviation="${Math.round(W * 0.018)}" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="shadow">
      <feDropShadow dx="0" dy="${Math.round(H * 0.006)}" stdDeviation="${Math.round(H * 0.01)}" flood-color="rgba(0,0,0,0.6)"/>
    </filter>
  </defs>

  <!-- Background -->
  <rect width="${W}" height="${H}" fill="url(#bg)"/>

  <!-- Accent band top-left -->
  <rect x="0" y="0" width="${Math.round(W * 0.6)}" height="${H}" fill="url(#accent)"/>

  <!-- Grid lines (subtle) -->
  ${[1, 2, 3].map(i => `<line x1="${Math.round(W * i * 0.25)}" y1="0" x2="${Math.round(W * i * 0.25)}" y2="${H}" stroke="${primaryColor}" stroke-opacity="0.04" stroke-width="1"/>`).join('\n  ')}
  ${[1, 2, 3].map(i => `<line x1="0" y1="${Math.round(H * i * 0.25)}" x2="${W}" y2="${Math.round(H * i * 0.25)}" stroke="${primaryColor}" stroke-opacity="0.04" stroke-width="1"/>`).join('\n  ')}

  <!-- Vignette -->
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>

  <!-- Top accent bar -->
  <rect x="0" y="0" width="${W}" height="${Math.round(H * 0.006)}" fill="${primaryColor}" opacity="0.8"/>

  <!-- Play button circle -->
  <circle cx="${cx}" cy="${cy}" r="${Math.round(playSize * 0.85)}" fill="${primaryColor}" opacity="0.15" filter="url(#glow)"/>
  <circle cx="${cx}" cy="${cy}" r="${Math.round(playSize * 0.7)}" fill="rgba(0,0,0,0.5)" stroke="${primaryColor}" stroke-width="${Math.round(W * 0.003)}" stroke-opacity="0.6"/>
  <path d="${playPath}" fill="${primaryColor}" filter="url(#glow)"/>

  <!-- Title -->
  <text
    x="${Math.round(W * 0.05)}"
    y="${Math.round(H * 0.78)}"
    font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
    font-size="${Math.round(H * 0.068)}"
    font-weight="700"
    fill="white"
    filter="url(#shadow)"
    letter-spacing="-0.02em"
  >${escapeXml(title)}</text>

  <!-- Subtitle -->
  ${subtitle ? `<text
    x="${Math.round(W * 0.05)}"
    y="${Math.round(H * 0.87)}"
    font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
    font-size="${Math.round(H * 0.032)}"
    font-weight="400"
    fill="rgba(255,255,255,0.55)"
    filter="url(#shadow)"
  >${escapeXml(subtitle)}</text>` : ''}

  <!-- Badges row -->
  <!-- Scene count badge -->
  <rect
    x="${Math.round(W * 0.05)}" y="${Math.round(H * 0.07)}"
    width="${Math.round(W * 0.12)}" height="${Math.round(H * 0.065)}"
    rx="${Math.round(H * 0.012)}"
    fill="${primaryColor}" opacity="0.85"
  />
  <text
    x="${Math.round(W * 0.05 + W * 0.06)}"
    y="${Math.round(H * 0.07 + H * 0.043)}"
    font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
    font-size="${Math.round(H * 0.03)}"
    font-weight="600"
    fill="white"
    text-anchor="middle"
  >${sceneCount} scene${sceneCount !== 1 ? 's' : ''}</text>

  <!-- Duration badge -->
  <rect
    x="${Math.round(W * 0.18)}" y="${Math.round(H * 0.07)}"
    width="${Math.round(W * 0.1)}" height="${Math.round(H * 0.065)}"
    rx="${Math.round(H * 0.012)}"
    fill="rgba(255,255,255,0.1)"
  />
  <text
    x="${Math.round(W * 0.18 + W * 0.05)}"
    y="${Math.round(H * 0.07 + H * 0.043)}"
    font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
    font-size="${Math.round(H * 0.03)}"
    font-weight="600"
    fill="rgba(255,255,255,0.75)"
    text-anchor="middle"
  >${escapeXml(durationStr)}</text>

  <!-- BOSS Videos watermark -->
  <text
    x="${Math.round(W * 0.95)}"
    y="${Math.round(H * 0.945)}"
    font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif"
    font-size="${Math.round(H * 0.025)}"
    font-weight="700"
    fill="rgba(255,255,255,0.25)"
    text-anchor="end"
    letter-spacing="0.05em"
  >BOSS VIDEOS</text>
</svg>`;
}

/**
 * thumbnailToDataUrl — wraps the SVG in a data URL for use in <img> tags.
 */
export function thumbnailToDataUrl(composition: VideoComposition, options?: ThumbnailOptions): string {
  const svg = generateThumbnail(composition, options);
  const encoded = encodeURIComponent(svg);
  return `data:image/svg+xml,${encoded}`;
}
