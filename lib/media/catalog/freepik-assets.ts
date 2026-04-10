/**
 * @module lib/media/catalog/freepik-assets
 * @description Curated seed catalog of Freepik free assets (photos, illustrations, vectors).
 *
 * NOTE: This catalog is seeded with representative entries. URLs will be
 * verified and replaced by a scraper task. Do not rely on all URLs resolving
 * until the scraper runs.
 *
 * License: Freepik Free License — attribution required.
 * Source: https://www.freepik.com
 */

import type { StockAsset, StockMediaType } from '../types';
import { makeAssetId } from '../types';

function fp(
  nativeId: string,
  title: string,
  description: string,
  tags: string[],
  mood: StockAsset['mood'],
  type: StockMediaType,
  width: number,
  height: number,
  aspectRatio: StockAsset['aspectRatio'],
): StockAsset {
  const ext = type === 'photo' ? 'jpg' : 'png';
  return {
    id: makeAssetId('freepik', nativeId),
    source: 'freepik',
    nativeId,
    type,
    title,
    description,
    tags,
    width,
    height,
    aspectRatio,
    mood,
    thumbnailUrl: `https://img.freepik.com/free-${type}/${nativeId}.${ext}?w=400`,
    previewUrl: `https://img.freepik.com/free-${type}/${nativeId}.${ext}?w=996`,
    downloadUrl: `https://img.freepik.com/free-${type}/${nativeId}.${ext}?w=2000`,
    attribution: {
      required: true,
      name: 'Freepik',
      url: `https://www.freepik.com/free-${type}/${nativeId}`,
      licenseName: 'Freepik Free License',
    },
    license: 'attribution-required',
    sourceUrl: `https://www.freepik.com/free-${type}/${nativeId}`,
  };
}

export const FREEPIK_CATALOG: StockAsset[] = [
  // ── Vectors / Icons (12) ─────────────────────────────────────
  fp('flat-icon-set-business-001', 'Business icon set', 'Flat icon set for business presentations', ['icons', 'business', 'flat', 'vector', 'set'], ['corporate', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('social-media-icons-pack-002', 'Social media icons', 'Social media icon pack', ['icons', 'social', 'vector', 'pack'], ['minimal'], 'vector', 2000, 2000, '1:1'),
  fp('minimal-line-icons-003', 'Minimal line icons', 'Minimal line style icon collection', ['icons', 'line', 'minimal', 'vector'], ['minimal'], 'vector', 2000, 2000, '1:1'),
  fp('gradient-ui-icons-004', 'Gradient UI icons', 'Colorful gradient UI icons', ['icons', 'gradient', 'ui', 'colorful', 'vector'], ['vibrant', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('ecommerce-icon-bundle-005', 'E-commerce icons', 'E-commerce icon bundle', ['icons', 'ecommerce', 'shopping', 'vector'], ['corporate'], 'vector', 2000, 2000, '1:1'),
  fp('abstract-geometric-vector-006', 'Abstract geometric', 'Abstract geometric vector composition', ['abstract', 'geometric', 'vector', 'shapes'], ['abstract', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('floral-pattern-vector-007', 'Floral pattern', 'Seamless floral vector pattern', ['floral', 'pattern', 'vector', 'nature', 'flowers'], ['nature', 'vibrant'], 'vector', 2000, 2000, '1:1'),
  fp('memphis-style-pattern-008', 'Memphis pattern', '80s Memphis style vector pattern', ['memphis', 'pattern', '80s', 'retro', 'vector'], ['vibrant', 'abstract'], 'vector', 2000, 2000, '1:1'),
  fp('wave-abstract-shapes-009', 'Wave shapes', 'Abstract wave vector shapes', ['wave', 'abstract', 'vector', 'shapes'], ['abstract', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('isometric-city-vector-010', 'Isometric city', 'Isometric city illustration vector', ['isometric', 'city', 'vector', 'urban'], ['urban', 'abstract'], 'vector', 2000, 2000, '1:1'),
  fp('logo-template-pack-011', 'Logo templates', 'Vector logo template pack', ['logo', 'template', 'vector', 'branding'], ['corporate', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('badge-vector-collection-012', 'Badge collection', 'Vintage badge vector collection', ['badge', 'vintage', 'vector', 'retro'], ['minimal', 'moody'], 'vector', 2000, 2000, '1:1'),

  // ── Illustrations (13) ───────────────────────────────────────
  fp('flat-character-working-013', 'Character working', 'Flat character working at desk illustration', ['character', 'working', 'flat', 'illustration', 'business'], ['corporate', 'lifestyle'], 'illustration', 2000, 1500, '4:3'),
  fp('team-collaboration-illus-014', 'Team collaboration', 'Team collaboration illustration', ['team', 'collaboration', 'illustration', 'business'], ['corporate'], 'illustration', 2000, 1500, '4:3'),
  fp('cloud-computing-illus-015', 'Cloud computing', 'Cloud computing concept illustration', ['cloud', 'computing', 'tech', 'illustration'], ['tech', 'abstract'], 'illustration', 2000, 1500, '4:3'),
  fp('data-analytics-illus-016', 'Data analytics', 'Data analytics dashboard illustration', ['data', 'analytics', 'tech', 'illustration', 'dashboard'], ['tech', 'corporate'], 'illustration', 2000, 1500, '4:3'),
  fp('mobile-app-ui-illus-017', 'Mobile app UI', 'Mobile app UI design illustration', ['mobile', 'app', 'ui', 'illustration', 'design'], ['tech', 'minimal'], 'illustration', 1500, 2000, '3:2'),
  fp('startup-growth-chart-018', 'Startup growth', 'Startup growth chart illustration', ['startup', 'growth', 'chart', 'business', 'illustration'], ['corporate'], 'illustration', 2000, 1500, '4:3'),
  fp('online-learning-illus-019', 'Online learning', 'Online learning education illustration', ['learning', 'education', 'online', 'illustration'], ['corporate', 'lifestyle'], 'illustration', 2000, 1500, '4:3'),
  fp('customer-support-illus-020', 'Customer support', 'Customer support agent illustration', ['support', 'customer', 'business', 'illustration'], ['corporate'], 'illustration', 2000, 1500, '4:3'),
  fp('delivery-service-illus-021', 'Delivery service', 'Delivery service illustration', ['delivery', 'service', 'business', 'illustration'], ['corporate', 'lifestyle'], 'illustration', 2000, 1500, '4:3'),
  fp('hand-drawn-doodles-022', 'Hand drawn doodles', 'Hand drawn doodle illustrations', ['hand drawn', 'doodle', 'sketch', 'illustration'], ['minimal', 'abstract'], 'illustration', 2000, 2000, '1:1'),
  fp('watercolor-landscape-023', 'Watercolor landscape', 'Watercolor landscape illustration', ['watercolor', 'landscape', 'art', 'illustration', 'nature'], ['nature', 'moody'], 'illustration', 2000, 1333, '3:2'),
  fp('cute-animal-characters-024', 'Animal characters', 'Cute animal character illustrations', ['animals', 'cute', 'characters', 'illustration', 'kids'], ['vibrant', 'lifestyle'], 'illustration', 2000, 2000, '1:1'),
  fp('3d-render-character-025', '3D character render', '3D character render illustration', ['3d', 'character', 'render', 'illustration'], ['abstract'], 'illustration', 2000, 2000, '1:1'),

  // ── Photos — Business (8) ────────────────────────────────────
  fp('business-handshake-026', 'Business handshake', 'Close up of business handshake', ['business', 'handshake', 'corporate', 'deal'], ['corporate'], 'photo', 2000, 1333, '3:2'),
  fp('office-meeting-room-027', 'Office meeting', 'Modern office meeting room', ['office', 'meeting', 'business', 'corporate'], ['corporate', 'minimal'], 'photo', 2000, 1333, '3:2'),
  fp('laptop-on-desk-top-view-028', 'Laptop top view', 'Top view of laptop on wooden desk', ['laptop', 'desk', 'top view', 'work'], ['tech', 'minimal'], 'photo', 2000, 1333, '3:2'),
  fp('woman-businesswoman-portrait-029', 'Businesswoman', 'Professional businesswoman portrait', ['woman', 'business', 'portrait', 'corporate'], ['corporate'], 'photo', 1333, 2000, '2:3'),
  fp('team-high-five-office-030', 'Team high five', 'Business team high fiving in office', ['team', 'business', 'celebration', 'office'], ['corporate', 'bright'], 'photo', 2000, 1333, '3:2'),
  fp('presentation-projector-031', 'Presentation', 'Business presentation with projector', ['presentation', 'business', 'projector', 'meeting'], ['corporate'], 'photo', 2000, 1333, '3:2'),
  fp('coffee-meeting-cafe-032', 'Coffee meeting', 'Business meeting at a cafe', ['coffee', 'meeting', 'business', 'cafe'], ['corporate', 'lifestyle'], 'photo', 2000, 1333, '3:2'),
  fp('finance-charts-screen-033', 'Finance charts', 'Finance charts on computer screen', ['finance', 'charts', 'screen', 'business', 'data'], ['tech', 'corporate'], 'photo', 2000, 1333, '3:2'),

  // ── Photos — Lifestyle & Nature (9) ──────────────────────────
  fp('sunset-mountains-landscape-034', 'Sunset mountains', 'Mountains at sunset landscape', ['mountains', 'sunset', 'nature', 'landscape'], ['nature', 'cinematic'], 'photo', 2000, 1333, '3:2'),
  fp('beach-palm-trees-035', 'Palm beach', 'Palm trees on tropical beach', ['beach', 'palm', 'tropical', 'nature'], ['nature', 'bright'], 'photo', 2000, 1333, '3:2'),
  fp('yoga-woman-beach-036', 'Beach yoga', 'Woman doing yoga on beach at sunrise', ['yoga', 'woman', 'beach', 'wellness'], ['lifestyle', 'bright'], 'photo', 2000, 1333, '3:2'),
  fp('healthy-food-salad-037', 'Healthy salad', 'Healthy salad bowl top view', ['food', 'salad', 'healthy', 'lifestyle'], ['lifestyle', 'bright', 'vibrant'], 'photo', 2000, 2000, '1:1'),
  fp('forest-path-sunlight-038', 'Forest path', 'Sunlit path through forest', ['forest', 'path', 'nature', 'sunlight'], ['nature', 'bright'], 'photo', 2000, 1333, '3:2'),
  fp('urban-skyline-night-039', 'Urban skyline', 'Urban skyline at night', ['city', 'skyline', 'urban', 'night'], ['urban', 'dark'], 'photo', 2000, 1333, '3:2'),
  fp('hands-smartphone-coffee-040', 'Phone and coffee', 'Hands with smartphone and coffee', ['smartphone', 'coffee', 'hands', 'lifestyle'], ['lifestyle', 'tech'], 'photo', 2000, 1333, '3:2'),
  fp('abstract-background-blue-041', 'Blue abstract bg', 'Blue abstract background', ['abstract', 'background', 'blue'], ['abstract', 'minimal'], 'photo', 2000, 1333, '3:2'),
  fp('vintage-workspace-desk-042', 'Vintage desk', 'Vintage workspace with typewriter', ['vintage', 'desk', 'workspace', 'retro'], ['moody', 'lifestyle'], 'photo', 2000, 1333, '3:2'),

  // ── UI / Mockups (8) ─────────────────────────────────────────
  fp('phone-mockup-white-043', 'Phone mockup', 'White phone mockup for app preview', ['mockup', 'phone', 'white', 'ui'], ['minimal'], 'vector', 2000, 2000, '1:1'),
  fp('laptop-mockup-desk-044', 'Laptop mockup', 'Laptop screen mockup on desk', ['mockup', 'laptop', 'desk', 'ui'], ['minimal', 'tech'], 'photo', 2000, 1333, '3:2'),
  fp('web-dashboard-mockup-045', 'Dashboard mockup', 'Web dashboard UI mockup', ['mockup', 'dashboard', 'web', 'ui'], ['tech', 'minimal'], 'vector', 2000, 1500, '4:3'),
  fp('app-interface-mockup-046', 'App interface', 'Mobile app interface mockup', ['mockup', 'app', 'mobile', 'ui'], ['tech', 'minimal'], 'vector', 1500, 2000, '3:2'),
  fp('ecommerce-template-047', 'E-commerce template', 'E-commerce website template', ['template', 'ecommerce', 'web', 'ui'], ['corporate', 'minimal'], 'vector', 2000, 1333, '3:2'),
  fp('social-post-template-048', 'Social post template', 'Social media post template', ['template', 'social', 'instagram', 'ui'], ['vibrant', 'minimal'], 'vector', 2000, 2000, '1:1'),
  fp('presentation-slide-template-049', 'Slide template', 'Presentation slide template', ['template', 'presentation', 'slide', 'business'], ['corporate', 'minimal'], 'vector', 2000, 1125, '16:9'),
  fp('resume-cv-template-050', 'Resume template', 'Modern resume CV template', ['resume', 'cv', 'template', 'business'], ['corporate', 'minimal'], 'vector', 1414, 2000, '2:3'),
];
