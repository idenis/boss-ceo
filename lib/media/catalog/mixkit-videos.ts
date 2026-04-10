/**
 * @module lib/media/catalog/mixkit-videos
 * @description Curated seed catalog of Mixkit free stock videos.
 *
 * NOTE: This catalog is seeded with representative entries. URLs will be
 * verified and replaced by a scraper task. Do not rely on all URLs resolving
 * until the scraper runs.
 *
 * License: Mixkit Stock Video Free License — free commercial, no attribution.
 * Source: https://mixkit.co/free-stock-video/
 */

import type { StockAsset } from '../types';
import { makeAssetId } from '../types';

function mk(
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
  const slug = nativeId;
  return {
    id: makeAssetId('mixkit', nativeId),
    source: 'mixkit',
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
    thumbnailUrl: `https://mixkit.imgix.net/videos/preview/mixkit-${slug}-0.jpg`,
    previewUrl: `https://assets.mixkit.co/videos/preview/mixkit-${slug}-small.mp4`,
    downloadUrl: `https://assets.mixkit.co/videos/${nativeId.split('-').pop()}/${nativeId.split('-').pop()}-hd_${width}_${height}_25fps.mp4`,
    attribution: { required: false, licenseName: 'Mixkit Stock Video Free License' },
    license: 'free-commercial',
    sourceUrl: `https://mixkit.co/free-stock-video/${nativeId}/`,
  };
}

export const MIXKIT_CATALOG: StockAsset[] = [
  // ── Abstract / Tech (12) ─────────────────────────────────────
  mk('abstract-digital-grid-3845', 'Abstract digital grid', 'A futuristic digital grid of blue lines moving towards the viewer', ['abstract', 'digital', 'grid', 'tech', 'futuristic', 'blue', 'dark'], ['abstract', 'tech', 'dark'], 20, 1920, 1080, '16:9'),
  mk('abstract-video-of-a-man-in-a-neon-tunnel-1251', 'Neon tunnel walk', 'Person walking through a glowing neon abstract tunnel', ['abstract', 'neon', 'tunnel', 'tech', 'cyber', 'dark', 'purple'], ['abstract', 'tech', 'dark'], 15, 1920, 1080, '16:9'),
  mk('digital-animation-of-futuristic-devices-99', 'Futuristic devices', 'Digital animation of futuristic holographic interfaces', ['tech', 'futuristic', 'digital', 'hologram', 'ui', 'blue'], ['tech', 'abstract'], 18, 1920, 1080, '16:9'),
  mk('glowing-particles-floating-in-the-dark-1803', 'Glowing particles', 'Bright particles floating softly against a dark background', ['particles', 'abstract', 'dark', 'glow', 'bokeh'], ['abstract', 'dark'], 12, 1920, 1080, '16:9'),
  mk('abstract-colorful-liquid-flow-2470', 'Colorful liquid flow', 'Abstract colorful liquid flowing in slow motion', ['liquid', 'abstract', 'colorful', 'vibrant', 'art'], ['abstract', 'vibrant'], 15, 1920, 1080, '16:9'),
  mk('lines-of-binary-code-on-a-screen-3097', 'Binary code screen', 'Green lines of binary code cascading on a dark screen', ['code', 'binary', 'tech', 'programming', 'dark', 'green'], ['tech', 'dark'], 10, 1920, 1080, '16:9'),
  mk('abstract-geometric-shapes-morphing-4521', 'Morphing geometry', 'Geometric shapes morphing and rotating in 3D space', ['geometric', 'abstract', '3d', 'shapes', 'minimal'], ['abstract', 'minimal'], 20, 1920, 1080, '16:9'),
  mk('data-visualization-dashboard-5631', 'Data dashboard', 'Animated data visualization with charts and metrics', ['data', 'dashboard', 'tech', 'charts', 'business'], ['tech', 'corporate'], 25, 1920, 1080, '16:9'),
  mk('circuit-board-close-up-7723', 'Circuit board macro', 'Macro shot of a circuit board with glowing traces', ['circuit', 'tech', 'hardware', 'macro', 'electronics'], ['tech'], 15, 1920, 1080, '16:9'),
  mk('abstract-waves-of-light-8812', 'Waves of light', 'Smooth abstract waves of light flowing across the frame', ['waves', 'light', 'abstract', 'smooth', 'flow'], ['abstract', 'bright'], 18, 1920, 1080, '16:9'),
  mk('glitch-effect-static-noise-9934', 'Glitch static', 'Glitch effect and static noise on a dark background', ['glitch', 'static', 'noise', 'tech', 'dark'], ['tech', 'dark', 'abstract'], 8, 1920, 1080, '16:9'),
  mk('ai-neural-network-animation-1102', 'Neural network', 'Animated neural network nodes and connections', ['ai', 'neural', 'network', 'tech', 'futuristic'], ['tech', 'abstract'], 22, 1920, 1080, '16:9'),

  // ── Nature / Cinematic (12) ──────────────────────────────────
  mk('ocean-waves-crashing-1196', 'Ocean waves', 'Cinematic shot of ocean waves crashing on the shore', ['ocean', 'waves', 'nature', 'water', 'cinematic', 'sea'], ['nature', 'cinematic'], 30, 1920, 1080, '16:9'),
  mk('forest-stream-flowing-2203', 'Forest stream', 'A clear stream flowing through a lush green forest', ['forest', 'stream', 'nature', 'water', 'green'], ['nature'], 25, 1920, 1080, '16:9'),
  mk('mountain-landscape-sunrise-3301', 'Mountain sunrise', 'Drone shot over mountain peaks at sunrise', ['mountain', 'sunrise', 'landscape', 'drone', 'cinematic', 'nature'], ['nature', 'cinematic', 'bright'], 28, 3840, 2160, '16:9'),
  mk('desert-dunes-aerial-4402', 'Desert dunes', 'Aerial view of golden desert dunes at sunset', ['desert', 'dunes', 'aerial', 'sunset', 'nature', 'golden'], ['nature', 'cinematic'], 20, 3840, 2160, '16:9'),
  mk('tropical-beach-waves-5511', 'Tropical beach', 'Crystal clear waves on a tropical beach', ['beach', 'tropical', 'waves', 'nature', 'bright'], ['nature', 'bright'], 15, 1920, 1080, '16:9'),
  mk('northern-lights-aurora-6678', 'Aurora borealis', 'Northern lights dancing across a starry sky', ['aurora', 'northern lights', 'night', 'nature', 'dark', 'cinematic'], ['nature', 'dark', 'cinematic'], 30, 1920, 1080, '16:9'),
  mk('rain-on-leaves-macro-7789', 'Rain on leaves', 'Macro shot of rain droplets on green leaves', ['rain', 'leaves', 'macro', 'nature', 'green'], ['nature', 'moody'], 12, 1920, 1080, '16:9'),
  mk('waterfall-slow-motion-8890', 'Waterfall slow-mo', 'Slow motion shot of a cascading waterfall', ['waterfall', 'water', 'nature', 'slow motion', 'cinematic'], ['nature', 'cinematic'], 18, 1920, 1080, '16:9'),
  mk('field-of-flowers-swaying-9901', 'Field of flowers', 'Colorful field of flowers swaying in the wind', ['flowers', 'field', 'nature', 'colorful', 'bright'], ['nature', 'bright', 'vibrant'], 20, 1920, 1080, '16:9'),
  mk('foggy-forest-morning-1010', 'Foggy forest', 'Atmospheric foggy forest in early morning', ['fog', 'forest', 'morning', 'nature', 'moody', 'cinematic'], ['nature', 'moody', 'cinematic'], 25, 1920, 1080, '16:9'),
  mk('clouds-time-lapse-sky-2020', 'Cloud timelapse', 'Timelapse of clouds moving across a blue sky', ['clouds', 'sky', 'timelapse', 'nature', 'blue'], ['nature', 'bright'], 15, 1920, 1080, '16:9'),
  mk('tropical-fish-coral-reef-3030', 'Coral reef fish', 'Colorful tropical fish swimming around a coral reef', ['fish', 'coral', 'reef', 'nature', 'underwater', 'colorful'], ['nature', 'vibrant'], 22, 1920, 1080, '16:9'),

  // ── Urban / Drone (8) ────────────────────────────────────────
  mk('aerial-view-of-city-skyline-night-4040', 'City skyline night', 'Aerial drone shot of a city skyline at night', ['city', 'skyline', 'night', 'drone', 'urban', 'dark'], ['urban', 'dark', 'cinematic'], 30, 3840, 2160, '16:9'),
  mk('busy-street-time-lapse-5050', 'Busy street timelapse', 'Time lapse of a busy urban street at night', ['street', 'city', 'timelapse', 'urban', 'night'], ['urban', 'dark'], 15, 1920, 1080, '16:9'),
  mk('highway-traffic-aerial-6060', 'Highway aerial', 'Aerial view of highway traffic flowing', ['highway', 'traffic', 'aerial', 'urban', 'drone'], ['urban'], 20, 3840, 2160, '16:9'),
  mk('neon-sign-in-alley-7070', 'Neon alley', 'Glowing neon sign in a dark urban alley', ['neon', 'alley', 'urban', 'night', 'moody', 'dark'], ['urban', 'dark', 'moody'], 12, 1920, 1080, '16:9'),
  mk('subway-train-passing-8080', 'Subway train', 'Subway train passing through an underground station', ['subway', 'train', 'urban', 'transport'], ['urban'], 10, 1920, 1080, '16:9'),
  mk('rooftop-city-sunset-9090', 'Rooftop sunset', 'View from a rooftop of the city at sunset', ['rooftop', 'city', 'sunset', 'urban', 'cinematic'], ['urban', 'cinematic'], 25, 1920, 1080, '16:9'),
  mk('bridge-traffic-night-1111', 'Bridge at night', 'Long exposure of traffic on a bridge at night', ['bridge', 'traffic', 'night', 'urban', 'long exposure'], ['urban', 'dark'], 18, 1920, 1080, '16:9'),
  mk('vertical-city-street-2121', 'Vertical city street', 'Vertical shot of a busy city street', ['city', 'street', 'urban', 'vertical'], ['urban'], 12, 1080, 1920, '9:16'),

  // ── Business / Lifestyle (10) ────────────────────────────────
  mk('business-meeting-office-3131', 'Business meeting', 'Professional business meeting in a modern office', ['business', 'meeting', 'office', 'corporate', 'people'], ['corporate', 'lifestyle'], 20, 1920, 1080, '16:9'),
  mk('typing-on-laptop-close-up-4141', 'Laptop typing', 'Close-up of hands typing on a laptop keyboard', ['laptop', 'typing', 'work', 'business', 'tech'], ['corporate', 'tech'], 15, 1920, 1080, '16:9'),
  mk('coffee-pour-slow-motion-5151', 'Coffee pour', 'Slow motion pouring of coffee into a cup', ['coffee', 'lifestyle', 'morning', 'drink'], ['lifestyle'], 10, 1920, 1080, '16:9'),
  mk('handshake-in-office-6161', 'Office handshake', 'Business handshake in a modern office setting', ['handshake', 'business', 'office', 'corporate', 'deal'], ['corporate'], 8, 1920, 1080, '16:9'),
  mk('people-working-in-coworking-space-7171', 'Coworking space', 'Diverse team working in a modern coworking space', ['coworking', 'team', 'business', 'office', 'people'], ['corporate', 'lifestyle'], 22, 1920, 1080, '16:9'),
  mk('home-office-setup-8181', 'Home office', 'Clean modern home office setup', ['home', 'office', 'minimal', 'lifestyle', 'workspace'], ['minimal', 'lifestyle'], 15, 1920, 1080, '16:9'),
  mk('chef-preparing-food-kitchen-9191', 'Chef cooking', 'Chef preparing food in a professional kitchen', ['chef', 'food', 'kitchen', 'cooking', 'lifestyle'], ['lifestyle'], 18, 1920, 1080, '16:9'),
  mk('yoga-class-morning-1212', 'Morning yoga', 'Yoga class practicing in a bright sunlit studio', ['yoga', 'wellness', 'morning', 'lifestyle', 'bright'], ['lifestyle', 'bright'], 20, 1920, 1080, '16:9'),
  mk('friends-laughing-cafe-2323', 'Friends at cafe', 'Friends laughing together at a cozy cafe', ['friends', 'cafe', 'lifestyle', 'people', 'happy'], ['lifestyle', 'bright'], 15, 1920, 1080, '16:9'),
  mk('vertical-coffee-pour-3434', 'Vertical coffee', 'Vertical shot of coffee being poured', ['coffee', 'vertical', 'lifestyle'], ['lifestyle'], 10, 1080, 1920, '9:16'),

  // ── Square / Loopable Backgrounds (8) ────────────────────────
  mk('square-gradient-loop-4545', 'Gradient loop', 'Seamless gradient color loop', ['gradient', 'loop', 'square', 'abstract', 'colorful'], ['abstract', 'vibrant'], 5, 1080, 1080, '1:1'),
  mk('square-particle-burst-5656', 'Particle burst', 'Square format particle burst animation', ['particles', 'burst', 'square', 'abstract'], ['abstract'], 6, 1080, 1080, '1:1'),
  mk('square-logo-reveal-bg-6767', 'Logo reveal background', 'Clean logo reveal background loop', ['logo', 'reveal', 'background', 'square', 'minimal'], ['minimal', 'abstract'], 5, 1080, 1080, '1:1'),
  mk('vertical-tiktok-bg-7878', 'Vertical TikTok background', 'Vertical background for short-form video', ['vertical', 'background', 'social', 'abstract'], ['abstract'], 10, 1080, 1920, '9:16'),
  mk('square-liquid-loop-8989', 'Liquid square loop', 'Seamless liquid motion square loop', ['liquid', 'loop', 'square', 'abstract'], ['abstract'], 5, 1080, 1080, '1:1'),
  mk('cinematic-black-background-9900', 'Black cinematic bg', 'Moody black cinematic background with subtle motion', ['black', 'dark', 'cinematic', 'background', 'moody'], ['dark', 'cinematic', 'moody'], 30, 1920, 1080, '16:9'),
  mk('white-studio-background-1023', 'White studio bg', 'Clean white studio background', ['white', 'clean', 'minimal', 'background', 'bright'], ['minimal', 'bright'], 15, 1920, 1080, '16:9'),
  mk('blue-abstract-loop-2134', 'Blue abstract loop', 'Smooth blue abstract loop', ['blue', 'abstract', 'loop', 'calm'], ['abstract', 'minimal'], 8, 1920, 1080, '16:9'),
];
