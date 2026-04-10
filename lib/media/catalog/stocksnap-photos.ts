/**
 * @module lib/media/catalog/stocksnap-photos
 * @description Curated seed catalog of StockSnap CC0 photos.
 *
 * NOTE: This catalog is seeded with representative entries. URLs will be
 * verified and replaced by a scraper task. Do not rely on all URLs resolving
 * until the scraper runs.
 *
 * License: CC0 — no attribution required.
 * Source: https://stocksnap.io
 */

import type { StockAsset } from '../types';
import { makeAssetId } from '../types';

function ss(
  nativeId: string,
  title: string,
  description: string,
  tags: string[],
  mood: StockAsset['mood'],
  width: number,
  height: number,
  aspectRatio: StockAsset['aspectRatio'],
): StockAsset {
  return {
    id: makeAssetId('stocksnap', nativeId),
    source: 'stocksnap',
    nativeId,
    type: 'photo',
    title,
    description,
    tags,
    width,
    height,
    aspectRatio,
    mood,
    thumbnailUrl: `https://cdn.stocksnap.io/img-thumbs/280h/${nativeId}.jpg`,
    previewUrl: `https://cdn.stocksnap.io/img-thumbs/960w/${nativeId}.jpg`,
    downloadUrl: `https://cdn.stocksnap.io/img-thumbs/original/${nativeId}.jpg`,
    attribution: { required: false, licenseName: 'CC0' },
    license: 'cc0',
    sourceUrl: `https://stocksnap.io/photo/${nativeId}`,
  };
}

export const STOCKSNAP_CATALOG: StockAsset[] = [
  // ── Minimal / Clean (12) ─────────────────────────────────────
  ss('MINIMAL001A', 'White minimal desk', 'Minimal white desk with laptop and coffee', ['minimal', 'desk', 'white', 'clean', 'workspace'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL002B', 'Empty white wall', 'Plain white wall with subtle shadow', ['minimal', 'white', 'wall', 'clean', 'background'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL003C', 'Marble texture', 'White marble texture with gold veins', ['marble', 'texture', 'white', 'minimal', 'luxury'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL004D', 'Flatlay stationery', 'Clean flatlay of minimalist stationery', ['flatlay', 'stationery', 'minimal', 'clean', 'desk'], ['minimal'], 4000, 4000, '1:1'),
  ss('MINIMAL005E', 'Concrete wall', 'Minimal concrete wall background', ['concrete', 'wall', 'minimal', 'grey', 'texture'], ['minimal'], 4000, 2667, '3:2'),
  ss('MINIMAL006F', 'White plant pot', 'Single plant in white pot on white background', ['plant', 'white', 'minimal', 'nature', 'clean'], ['minimal', 'bright', 'nature'], 4000, 4000, '1:1'),
  ss('MINIMAL007G', 'Minimal bookshelf', 'Minimalist bookshelf with few books', ['books', 'minimal', 'shelf', 'clean'], ['minimal'], 4000, 2667, '3:2'),
  ss('MINIMAL008H', 'Clean kitchen counter', 'Minimal clean white kitchen counter', ['kitchen', 'minimal', 'white', 'clean', 'home'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL009I', 'Pastel gradient bg', 'Soft pastel gradient background', ['pastel', 'gradient', 'minimal', 'background', 'soft'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL010J', 'Black minimal bg', 'Pure black minimal background', ['black', 'minimal', 'background', 'dark'], ['minimal', 'dark'], 4000, 2667, '3:2'),
  ss('MINIMAL011K', 'Scandinavian interior', 'Clean Scandinavian home interior', ['scandinavian', 'interior', 'minimal', 'home', 'clean'], ['minimal', 'bright'], 4000, 2667, '3:2'),
  ss('MINIMAL012L', 'Minimal chair', 'Single designer chair on white', ['chair', 'minimal', 'design', 'furniture'], ['minimal', 'bright'], 4000, 2667, '3:2'),

  // ── Architecture / Modern (10) ───────────────────────────────
  ss('ARCH001A', 'Glass building facade', 'Modern glass building facade', ['architecture', 'glass', 'building', 'modern', 'urban'], ['urban', 'minimal'], 4000, 2667, '3:2'),
  ss('ARCH002B', 'Spiral staircase', 'Artistic spiral staircase from above', ['staircase', 'architecture', 'spiral', 'design'], ['minimal', 'abstract'], 4000, 2667, '3:2'),
  ss('ARCH003C', 'Concrete brutalist', 'Brutalist concrete architecture', ['brutalist', 'concrete', 'architecture', 'urban'], ['urban', 'minimal'], 4000, 2667, '3:2'),
  ss('ARCH004D', 'Modern library interior', 'Modern library with tall shelves', ['library', 'modern', 'architecture', 'books'], ['minimal'], 4000, 2667, '3:2'),
  ss('ARCH005E', 'Minimalist bridge', 'Clean modern pedestrian bridge', ['bridge', 'architecture', 'modern', 'minimal'], ['minimal', 'urban'], 4000, 2667, '3:2'),
  ss('ARCH006F', 'Geometric ceiling', 'Geometric patterned ceiling from below', ['geometric', 'ceiling', 'pattern', 'architecture'], ['abstract', 'minimal'], 4000, 2667, '3:2'),
  ss('ARCH007G', 'Skyscraper upward', 'Looking up at a glass skyscraper', ['skyscraper', 'glass', 'upward', 'urban'], ['urban'], 2667, 4000, '2:3'),
  ss('ARCH008H', 'Empty modern lobby', 'Empty modern hotel lobby', ['lobby', 'hotel', 'modern', 'architecture', 'empty'], ['minimal'], 4000, 2667, '3:2'),
  ss('ARCH009I', 'Industrial warehouse', 'Industrial warehouse interior', ['warehouse', 'industrial', 'architecture'], ['urban', 'moody'], 4000, 2667, '3:2'),
  ss('ARCH010J', 'Gothic cathedral', 'Interior of gothic cathedral arches', ['gothic', 'cathedral', 'architecture', 'historic'], ['moody', 'cinematic'], 2667, 4000, '2:3'),

  // ── Nature (10) ──────────────────────────────────────────────
  ss('NATURE001A', 'Forest path morning', 'Sunlit forest path in the morning', ['forest', 'path', 'nature', 'morning', 'green'], ['nature', 'bright'], 4000, 2667, '3:2'),
  ss('NATURE002B', 'Mountain lake reflection', 'Mountain reflected in calm lake', ['mountain', 'lake', 'reflection', 'nature'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  ss('NATURE003C', 'Beach sand waves', 'Patterns in beach sand from waves', ['beach', 'sand', 'waves', 'nature', 'minimal'], ['nature', 'minimal'], 4000, 2667, '3:2'),
  ss('NATURE004D', 'Desert dunes golden', 'Golden desert dunes at sunset', ['desert', 'dunes', 'sunset', 'nature', 'golden'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  ss('NATURE005E', 'Tropical leaves', 'Close up of tropical green leaves', ['tropical', 'leaves', 'nature', 'green', 'plants'], ['nature'], 4000, 2667, '3:2'),
  ss('NATURE006F', 'Snow covered pines', 'Snow covered pine trees', ['snow', 'pine', 'trees', 'winter', 'nature'], ['nature', 'minimal'], 4000, 2667, '3:2'),
  ss('NATURE007G', 'Autumn forest colors', 'Colorful autumn forest', ['autumn', 'forest', 'colorful', 'nature', 'fall'], ['nature', 'vibrant'], 4000, 2667, '3:2'),
  ss('NATURE008H', 'Ocean horizon sunset', 'Ocean horizon at sunset', ['ocean', 'horizon', 'sunset', 'nature', 'minimal'], ['nature', 'cinematic', 'minimal'], 4000, 2667, '3:2'),
  ss('NATURE009I', 'Waterfall long exposure', 'Silky waterfall in long exposure', ['waterfall', 'water', 'nature', 'long exposure'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  ss('NATURE010J', 'Dew on grass', 'Morning dew drops on grass', ['dew', 'grass', 'nature', 'macro', 'morning'], ['nature', 'bright'], 4000, 2667, '3:2'),

  // ── People / Portraits (10) ──────────────────────────────────
  ss('PEOPLE001A', 'Woman at laptop', 'Woman working at laptop in cafe', ['woman', 'laptop', 'work', 'cafe', 'lifestyle'], ['lifestyle', 'corporate'], 4000, 2667, '3:2'),
  ss('PEOPLE002B', 'Man portrait studio', 'Professional man portrait in studio', ['man', 'portrait', 'professional', 'studio'], ['corporate', 'minimal'], 2667, 4000, '2:3'),
  ss('PEOPLE003C', 'Friends laughing outside', 'Group of friends laughing outside', ['friends', 'group', 'happy', 'outdoor', 'lifestyle'], ['lifestyle', 'bright'], 4000, 2667, '3:2'),
  ss('PEOPLE004D', 'Child reading book', 'Child reading a book by window', ['child', 'reading', 'book', 'lifestyle'], ['lifestyle', 'bright'], 4000, 2667, '3:2'),
  ss('PEOPLE005E', 'Elderly couple walking', 'Elderly couple walking in park', ['elderly', 'couple', 'park', 'walking', 'lifestyle'], ['lifestyle'], 4000, 2667, '3:2'),
  ss('PEOPLE006F', 'Woman yoga beach', 'Woman doing yoga on beach', ['yoga', 'woman', 'beach', 'wellness', 'lifestyle'], ['lifestyle', 'bright'], 4000, 2667, '3:2'),
  ss('PEOPLE007G', 'Chef in kitchen', 'Chef working in professional kitchen', ['chef', 'kitchen', 'cooking', 'food', 'lifestyle'], ['lifestyle'], 4000, 2667, '3:2'),
  ss('PEOPLE008H', 'Business team meeting', 'Business team in a meeting', ['business', 'team', 'meeting', 'corporate', 'office'], ['corporate'], 4000, 2667, '3:2'),
  ss('PEOPLE009I', 'Hands typing keyboard', 'Hands typing on mechanical keyboard', ['hands', 'typing', 'keyboard', 'work', 'tech'], ['tech', 'corporate'], 4000, 2667, '3:2'),
  ss('PEOPLE010J', 'Runner sunset', 'Silhouette of runner at sunset', ['runner', 'sunset', 'silhouette', 'fitness', 'lifestyle'], ['lifestyle', 'cinematic'], 4000, 2667, '3:2'),

  // ── Tech / Business (8) ──────────────────────────────────────
  ss('TECH001A', 'Macbook on desk', 'Macbook on a clean wooden desk', ['macbook', 'laptop', 'desk', 'tech', 'workspace'], ['tech', 'minimal'], 4000, 2667, '3:2'),
  ss('TECH002B', 'Smartphone on marble', 'Smartphone on marble surface', ['smartphone', 'phone', 'tech', 'marble', 'minimal'], ['tech', 'minimal'], 4000, 2667, '3:2'),
  ss('TECH003C', 'Code on screen', 'Close up of code on a monitor', ['code', 'programming', 'screen', 'tech', 'dark'], ['tech', 'dark'], 4000, 2667, '3:2'),
  ss('TECH004D', 'Headphones on desk', 'Wireless headphones on minimal desk', ['headphones', 'tech', 'minimal', 'audio'], ['tech', 'minimal'], 4000, 2667, '3:2'),
  ss('TECH005E', 'Office workspace', 'Modern office workspace overhead', ['office', 'workspace', 'desk', 'business', 'corporate'], ['corporate', 'minimal'], 4000, 2667, '3:2'),
  ss('TECH006F', 'Whiteboard notes', 'Whiteboard with brainstorm notes', ['whiteboard', 'notes', 'business', 'brainstorm'], ['corporate'], 4000, 2667, '3:2'),
  ss('TECH007G', 'Smart watch closeup', 'Close up of smart watch on wrist', ['watch', 'wearable', 'tech', 'macro'], ['tech'], 4000, 2667, '3:2'),
  ss('TECH008H', 'Coworking space wide', 'Wide shot of modern coworking space', ['coworking', 'office', 'workspace', 'business'], ['corporate', 'lifestyle'], 4000, 2667, '3:2'),
];
