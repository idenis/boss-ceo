/**
 * @module lib/media/catalog/coverr-videos
 * @description Curated seed catalog of Coverr free stock videos.
 *
 * NOTE: This catalog is seeded with representative entries. URLs will be
 * verified and replaced by a scraper task. Do not rely on all URLs resolving
 * until the scraper runs.
 *
 * License: Coverr License — free commercial, no attribution.
 * Source: https://coverr.co
 */

import type { StockAsset } from '../types';
import { makeAssetId } from '../types';

function cv(
  nativeId: string,
  title: string,
  description: string,
  tags: string[],
  mood: StockAsset['mood'],
  durationSec: number,
  width: number,
  height: number,
  aspectRatio: StockAsset['aspectRatio'],
): StockAsset {
  return {
    id: makeAssetId('coverr', nativeId),
    source: 'coverr',
    nativeId,
    type: 'video',
    title,
    description,
    tags,
    durationSec,
    width,
    height,
    aspectRatio,
    mood,
    thumbnailUrl: `https://coverr.co/images/${nativeId}.jpg`,
    previewUrl: `https://coverr.co/s3/mp4/${nativeId}-preview.mp4`,
    downloadUrl: `https://coverr.co/s3/mp4/${nativeId}.mp4`,
    attribution: { required: false, licenseName: 'Coverr License' },
    license: 'free-commercial',
    sourceUrl: `https://coverr.co/videos/${nativeId}`,
  };
}

export const COVERR_CATALOG: StockAsset[] = [
  // ── Nature / Cinematic (12) ──────────────────────────────────
  cv('sunset-over-calm-sea', 'Sunset over calm sea', 'Cinematic sunset over calm ocean waters', ['sunset', 'sea', 'ocean', 'nature', 'cinematic', 'golden'], ['nature', 'cinematic'], 20, 1920, 1080, '16:9'),
  cv('misty-mountain-forest', 'Misty mountain forest', 'Mist rolling over a forested mountain range', ['mountain', 'forest', 'mist', 'nature', 'moody'], ['nature', 'moody', 'cinematic'], 18, 1920, 1080, '16:9'),
  cv('autumn-leaves-falling', 'Autumn leaves', 'Autumn leaves falling in slow motion', ['autumn', 'leaves', 'nature', 'fall', 'seasonal'], ['nature', 'cinematic'], 15, 1920, 1080, '16:9'),
  cv('waves-on-rocky-beach', 'Waves on rocks', 'Waves crashing against a rocky beach', ['waves', 'rocks', 'beach', 'nature', 'ocean'], ['nature', 'cinematic'], 25, 1920, 1080, '16:9'),
  cv('cherry-blossom-wind', 'Cherry blossoms', 'Cherry blossom petals swaying in the wind', ['cherry blossom', 'spring', 'nature', 'pink', 'flowers'], ['nature', 'bright'], 12, 1920, 1080, '16:9'),
  cv('snowy-mountain-peaks', 'Snowy peaks', 'Aerial view of snow-covered mountain peaks', ['snow', 'mountain', 'aerial', 'nature', 'winter', 'cinematic'], ['nature', 'cinematic'], 22, 3840, 2160, '16:9'),
  cv('bamboo-forest-walk', 'Bamboo forest', 'Walking through a serene bamboo forest', ['bamboo', 'forest', 'nature', 'green', 'calm'], ['nature', 'minimal'], 18, 1920, 1080, '16:9'),
  cv('lavender-field-breeze', 'Lavender field', 'Lavender field gently swaying in the breeze', ['lavender', 'field', 'nature', 'purple', 'flowers'], ['nature', 'vibrant'], 20, 1920, 1080, '16:9'),
  cv('milky-way-time-lapse', 'Milky Way timelapse', 'Timelapse of the Milky Way over a dark landscape', ['milky way', 'stars', 'night', 'nature', 'dark', 'cinematic'], ['nature', 'dark', 'cinematic'], 25, 1920, 1080, '16:9'),
  cv('deer-in-forest-clearing', 'Deer in forest', 'Deer standing in a sunlit forest clearing', ['deer', 'forest', 'wildlife', 'nature', 'animals'], ['nature', 'bright'], 15, 1920, 1080, '16:9'),
  cv('tropical-waterfall-drone', 'Tropical waterfall', 'Drone shot of a tropical waterfall in the jungle', ['waterfall', 'tropical', 'drone', 'nature', 'cinematic'], ['nature', 'cinematic'], 28, 3840, 2160, '16:9'),
  cv('frozen-lake-winter', 'Frozen lake', 'Wide shot of a frozen winter lake', ['lake', 'frozen', 'winter', 'nature', 'snow', 'cold'], ['nature', 'minimal'], 20, 1920, 1080, '16:9'),

  // ── Urban / City (10) ────────────────────────────────────────
  cv('new-york-skyline-dusk', 'NYC skyline dusk', 'New York City skyline at dusk', ['new york', 'city', 'skyline', 'urban', 'dusk'], ['urban', 'cinematic'], 22, 1920, 1080, '16:9'),
  cv('tokyo-shibuya-crossing', 'Shibuya crossing', 'Crowded Shibuya crossing in Tokyo', ['tokyo', 'shibuya', 'city', 'urban', 'crowd', 'japan'], ['urban'], 18, 1920, 1080, '16:9'),
  cv('paris-eiffel-tower-night', 'Eiffel Tower night', 'Eiffel Tower illuminated at night', ['paris', 'eiffel', 'france', 'urban', 'night', 'landmark'], ['urban', 'dark', 'cinematic'], 15, 1920, 1080, '16:9'),
  cv('london-bridge-traffic', 'London bridge traffic', 'Traffic on a London bridge at sunset', ['london', 'bridge', 'traffic', 'urban', 'uk'], ['urban'], 20, 1920, 1080, '16:9'),
  cv('dubai-skyline-aerial', 'Dubai skyline aerial', 'Aerial shot of the Dubai skyline at golden hour', ['dubai', 'skyline', 'aerial', 'urban', 'golden hour'], ['urban', 'cinematic', 'bright'], 25, 3840, 2160, '16:9'),
  cv('empty-street-rain', 'Rainy empty street', 'Empty city street during heavy rain', ['rain', 'street', 'urban', 'moody', 'wet'], ['urban', 'moody', 'dark'], 18, 1920, 1080, '16:9'),
  cv('cafe-window-street-view', 'Cafe window view', 'View from a cafe window of a busy street', ['cafe', 'window', 'street', 'urban', 'lifestyle'], ['urban', 'lifestyle'], 15, 1920, 1080, '16:9'),
  cv('skyscraper-glass-facade', 'Skyscraper glass', 'Upward shot of a modern glass skyscraper', ['skyscraper', 'glass', 'architecture', 'urban', 'modern'], ['urban', 'minimal'], 12, 1920, 1080, '16:9'),
  cv('vertical-tokyo-street', 'Vertical Tokyo', 'Vertical shot of a neon Tokyo street', ['tokyo', 'vertical', 'urban', 'neon', 'night'], ['urban', 'dark'], 15, 1080, 1920, '9:16'),
  cv('city-bike-lane', 'City bike lane', 'Cyclists riding in a dedicated city bike lane', ['bike', 'city', 'urban', 'transport', 'lifestyle'], ['urban', 'lifestyle'], 18, 1920, 1080, '16:9'),

  // ── Business / Lifestyle (10) ────────────────────────────────
  cv('team-brainstorm-whiteboard', 'Team brainstorm', 'Team brainstorming around a whiteboard', ['team', 'brainstorm', 'business', 'meeting', 'corporate'], ['corporate'], 20, 1920, 1080, '16:9'),
  cv('coffee-shop-morning', 'Coffee shop morning', 'Busy coffee shop in the morning', ['coffee', 'shop', 'morning', 'lifestyle', 'cafe'], ['lifestyle', 'bright'], 18, 1920, 1080, '16:9'),
  cv('freelancer-home-desk', 'Freelancer at desk', 'Freelancer working at a home desk', ['freelance', 'home', 'desk', 'work', 'lifestyle'], ['lifestyle', 'corporate'], 22, 1920, 1080, '16:9'),
  cv('conference-room-presentation', 'Conference presentation', 'Professional giving a conference room presentation', ['conference', 'presentation', 'business', 'corporate', 'meeting'], ['corporate'], 25, 1920, 1080, '16:9'),
  cv('running-in-park-morning', 'Morning run', 'Runner jogging through a park in the morning', ['running', 'park', 'morning', 'lifestyle', 'fitness'], ['lifestyle', 'nature', 'bright'], 15, 1920, 1080, '16:9'),
  cv('family-dinner-table', 'Family dinner', 'Family sharing a meal at the dinner table', ['family', 'dinner', 'lifestyle', 'home', 'food'], ['lifestyle'], 18, 1920, 1080, '16:9'),
  cv('artist-painting-studio', 'Artist painting', 'Artist painting in a bright studio', ['artist', 'painting', 'studio', 'lifestyle', 'creative'], ['lifestyle', 'bright'], 20, 1920, 1080, '16:9'),
  cv('makeup-artist-closeup', 'Makeup artist', 'Close-up of a makeup artist at work', ['makeup', 'beauty', 'artist', 'lifestyle', 'closeup'], ['lifestyle'], 12, 1920, 1080, '16:9'),
  cv('startup-office-vibe', 'Startup office', 'Vibrant startup office atmosphere', ['startup', 'office', 'business', 'corporate', 'tech'], ['corporate', 'tech'], 22, 1920, 1080, '16:9'),
  cv('vertical-coffee-morning', 'Vertical coffee morning', 'Vertical shot of morning coffee ritual', ['coffee', 'morning', 'vertical', 'lifestyle'], ['lifestyle'], 10, 1080, 1920, '9:16'),

  // ── Tech / Abstract (10) ─────────────────────────────────────
  cv('fiber-optic-cables-glow', 'Fiber optic cables', 'Glowing fiber optic cables in the dark', ['fiber optic', 'cables', 'tech', 'glow', 'dark'], ['tech', 'dark'], 15, 1920, 1080, '16:9'),
  cv('server-room-leds', 'Server room LEDs', 'Server room with blinking LED lights', ['server', 'data center', 'tech', 'leds', 'dark'], ['tech', 'dark'], 18, 1920, 1080, '16:9'),
  cv('holographic-earth-globe', 'Holographic globe', 'Holographic earth globe rotating in space', ['hologram', 'earth', 'globe', 'tech', 'futuristic'], ['tech', 'abstract'], 20, 1920, 1080, '16:9'),
  cv('3d-abstract-shapes', '3D abstract shapes', 'Floating 3D abstract geometric shapes', ['3d', 'abstract', 'geometric', 'shapes', 'minimal'], ['abstract', 'minimal'], 15, 1920, 1080, '16:9'),
  cv('glowing-blue-particles', 'Blue particles', 'Glowing blue particles drifting through space', ['particles', 'blue', 'glow', 'abstract', 'space'], ['abstract', 'dark'], 12, 1920, 1080, '16:9'),
  cv('gold-liquid-swirl', 'Gold liquid swirl', 'Elegant gold liquid swirling in slow motion', ['gold', 'liquid', 'luxury', 'abstract', 'elegant'], ['abstract', 'vibrant'], 14, 1920, 1080, '16:9'),
  cv('pink-smoke-reveal', 'Pink smoke', 'Pink smoke reveal against a black background', ['smoke', 'pink', 'abstract', 'reveal', 'dark'], ['abstract', 'dark'], 8, 1920, 1080, '16:9'),
  cv('tech-circuit-animation', 'Tech circuit anim', 'Animated tech circuit pattern', ['circuit', 'tech', 'animation', 'pattern', 'blue'], ['tech', 'abstract'], 15, 1920, 1080, '16:9'),
  cv('square-abstract-loop-coverr', 'Square abstract loop', 'Square format abstract loop for social', ['square', 'abstract', 'loop', 'social'], ['abstract'], 6, 1080, 1080, '1:1'),
  cv('cinematic-dark-background', 'Dark cinematic bg', 'Dark cinematic background with subtle light rays', ['dark', 'cinematic', 'background', 'moody', 'rays'], ['dark', 'cinematic', 'moody'], 20, 1920, 1080, '16:9'),

  // ── Food / Misc (8) ──────────────────────────────────────────
  cv('pizza-being-cut', 'Pizza slice', 'Fresh pizza being cut into slices', ['pizza', 'food', 'cooking', 'lifestyle'], ['lifestyle', 'vibrant'], 10, 1920, 1080, '16:9'),
  cv('pouring-wine-glass', 'Pouring wine', 'Red wine being poured into a glass', ['wine', 'drink', 'lifestyle', 'elegant'], ['lifestyle', 'moody'], 8, 1920, 1080, '16:9'),
  cv('fresh-vegetables-market', 'Fresh vegetables', 'Fresh vegetables at a farmers market', ['vegetables', 'market', 'food', 'fresh', 'healthy'], ['lifestyle', 'vibrant'], 15, 1920, 1080, '16:9'),
  cv('dog-running-beach', 'Dog on beach', 'Happy dog running on the beach', ['dog', 'beach', 'pet', 'happy', 'nature'], ['nature', 'lifestyle', 'bright'], 12, 1920, 1080, '16:9'),
  cv('child-laughing-park', 'Child laughing', 'Child laughing and playing in a park', ['child', 'park', 'happy', 'family', 'lifestyle'], ['lifestyle', 'bright'], 10, 1920, 1080, '16:9'),
  cv('hot-air-balloons-sunrise', 'Hot air balloons', 'Hot air balloons at sunrise', ['balloons', 'sunrise', 'travel', 'cinematic', 'colorful'], ['cinematic', 'vibrant'], 20, 1920, 1080, '16:9'),
  cv('vinyl-record-spinning', 'Vinyl record', 'Vinyl record spinning on a turntable', ['vinyl', 'music', 'record', 'retro', 'lifestyle'], ['lifestyle', 'moody'], 12, 1920, 1080, '16:9'),
  cv('books-on-shelf-zoom', 'Library books', 'Zoom across books on a library shelf', ['books', 'library', 'reading', 'lifestyle', 'minimal'], ['minimal', 'lifestyle'], 10, 1920, 1080, '16:9'),
];
