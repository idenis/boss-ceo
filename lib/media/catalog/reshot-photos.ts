/**
 * @module lib/media/catalog/reshot-photos
 * @description Curated seed catalog of Reshot "non-generic" photos.
 *
 * NOTE: This catalog is seeded with representative entries. URLs will be
 * verified and replaced by a scraper task. Do not rely on all URLs resolving
 * until the scraper runs.
 *
 * License: Reshot Free License — free commercial.
 * Source: https://www.reshot.com
 */

import type { StockAsset } from '../types';
import { makeAssetId } from '../types';

function rs(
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
    id: makeAssetId('reshot', nativeId),
    source: 'reshot',
    nativeId,
    type: 'photo',
    title,
    description,
    tags,
    width,
    height,
    aspectRatio,
    mood,
    thumbnailUrl: `https://www.reshot.com/preview-assets/photos/${nativeId}/reshot-photo-${nativeId}.jpg`,
    previewUrl: `https://www.reshot.com/preview-assets/photos/${nativeId}/reshot-photo-${nativeId}-large.jpg`,
    downloadUrl: `https://www.reshot.com/preview-assets/photos/${nativeId}/reshot-photo-${nativeId}-original.jpg`,
    attribution: { required: false, licenseName: 'Reshot Free License' },
    license: 'free-commercial',
    sourceUrl: `https://www.reshot.com/free-stock-photos/${nativeId}/`,
  };
}

export const RESHOT_CATALOG: StockAsset[] = [
  // ── Authentic People (14) ────────────────────────────────────
  rs('authentic-woman-street-ABC123', 'Woman on street', 'Authentic candid of woman walking on city street', ['woman', 'street', 'authentic', 'candid', 'urban', 'people'], ['urban', 'lifestyle'], 4000, 2667, '3:2'),
  rs('man-beard-window-DEF456', 'Man by window', 'Bearded man in thought by a window', ['man', 'beard', 'window', 'thoughtful', 'portrait'], ['moody', 'lifestyle'], 2667, 4000, '2:3'),
  rs('grandmother-cooking-GHI789', 'Grandmother cooking', 'Grandmother cooking in her home kitchen', ['grandmother', 'elderly', 'cooking', 'home', 'authentic', 'family'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('skater-kid-park-JKL012', 'Skater kid', 'Young skater at the skate park', ['skater', 'kid', 'youth', 'urban', 'authentic'], ['urban', 'lifestyle'], 4000, 2667, '3:2'),
  rs('farmer-hands-soil-MNO345', 'Farmer hands', 'Close up of farmer hands in soil', ['farmer', 'hands', 'soil', 'authentic', 'work'], ['lifestyle', 'nature'], 4000, 2667, '3:2'),
  rs('musician-guitar-room-PQR678', 'Musician with guitar', 'Musician playing guitar in a cozy room', ['musician', 'guitar', 'music', 'authentic', 'lifestyle'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('woman-laughing-cafe-STU901', 'Laughing in cafe', 'Real moment of woman laughing in a cafe', ['woman', 'cafe', 'laughing', 'authentic', 'happy'], ['lifestyle', 'bright'], 4000, 2667, '3:2'),
  rs('dancer-studio-motion-VWX234', 'Dancer in studio', 'Dancer mid-movement in studio', ['dancer', 'dance', 'motion', 'studio', 'art'], ['lifestyle', 'cinematic'], 2667, 4000, '2:3'),
  rs('fisherman-boat-dawn-YZA567', 'Fisherman at dawn', 'Fisherman preparing boat at dawn', ['fisherman', 'boat', 'dawn', 'authentic', 'work'], ['lifestyle', 'moody', 'cinematic'], 4000, 2667, '3:2'),
  rs('potter-hands-wheel-BCD890', 'Potter at wheel', 'Potter shaping clay on a wheel', ['potter', 'pottery', 'hands', 'craft', 'authentic'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('street-vendor-market-EFG123', 'Street vendor', 'Street vendor at a local market', ['vendor', 'market', 'street', 'authentic', 'urban'], ['urban', 'lifestyle'], 4000, 2667, '3:2'),
  rs('artist-paint-splatter-HIJ456', 'Artist at work', 'Artist with paint splattered hands', ['artist', 'paint', 'hands', 'authentic', 'creative'], ['lifestyle', 'vibrant'], 4000, 2667, '3:2'),
  rs('father-child-walking-KLM789', 'Father and child', 'Father holding hands with child walking', ['father', 'child', 'family', 'authentic', 'walking'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('woman-reading-park-NOP012', 'Reading in park', 'Woman reading a book in a park', ['woman', 'reading', 'park', 'lifestyle', 'authentic'], ['lifestyle', 'nature'], 4000, 2667, '3:2'),

  // ── Work / Craft (10) ────────────────────────────────────────
  rs('woodworker-shop-QRS345', 'Woodworker shop', 'Woodworker in a rustic workshop', ['woodworker', 'craft', 'shop', 'work', 'authentic'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('barista-latte-art-TUV678', 'Barista latte art', 'Barista creating latte art', ['barista', 'coffee', 'latte', 'cafe', 'craft'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('mechanic-engine-WXY901', 'Mechanic at engine', 'Mechanic working on a car engine', ['mechanic', 'engine', 'car', 'work', 'authentic'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('florist-arrangement-ZAB234', 'Florist arrangement', 'Florist arranging flowers', ['florist', 'flowers', 'arrangement', 'craft', 'work'], ['lifestyle', 'vibrant'], 4000, 2667, '3:2'),
  rs('tailor-sewing-CDE567', 'Tailor sewing', 'Tailor at work on a sewing machine', ['tailor', 'sewing', 'craft', 'work', 'authentic'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('baker-dough-FGH890', 'Baker kneading', 'Baker kneading dough', ['baker', 'dough', 'bread', 'craft', 'food'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('jeweler-detail-IJK123', 'Jeweler at work', 'Jeweler working on fine detail', ['jeweler', 'jewelry', 'craft', 'detail', 'macro'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('photographer-camera-LMN456', 'Photographer', 'Photographer with vintage camera', ['photographer', 'camera', 'vintage', 'art'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('writer-typewriter-OPQ789', 'Writer at typewriter', 'Writer at a vintage typewriter', ['writer', 'typewriter', 'vintage', 'work', 'creative'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('blacksmith-forge-RST012', 'Blacksmith forge', 'Blacksmith at a glowing forge', ['blacksmith', 'forge', 'craft', 'fire', 'work'], ['moody', 'dark'], 4000, 2667, '3:2'),

  // ── Food (8) ─────────────────────────────────────────────────
  rs('rustic-bread-loaf-UVW345', 'Rustic bread', 'Rustic bread loaf on wooden board', ['bread', 'food', 'rustic', 'wooden'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('overhead-breakfast-XYZ678', 'Overhead breakfast', 'Overhead shot of breakfast spread', ['breakfast', 'food', 'overhead', 'flatlay'], ['lifestyle', 'bright'], 4000, 4000, '1:1'),
  rs('street-food-tacos-ABC901', 'Street tacos', 'Authentic street tacos on a plate', ['tacos', 'food', 'street', 'mexican'], ['lifestyle', 'vibrant'], 4000, 2667, '3:2'),
  rs('fresh-berries-bowl-DEF234', 'Fresh berries', 'Bowl of fresh mixed berries', ['berries', 'food', 'fresh', 'healthy'], ['lifestyle', 'vibrant', 'bright'], 4000, 2667, '3:2'),
  rs('ramen-bowl-chopsticks-GHI567', 'Ramen bowl', 'Steaming ramen bowl with chopsticks', ['ramen', 'food', 'japanese', 'noodles'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('cheese-board-wine-JKL890', 'Cheese board', 'Artisan cheese board with wine', ['cheese', 'wine', 'food', 'board'], ['lifestyle'], 4000, 2667, '3:2'),
  rs('coffee-beans-roasting-MNO123', 'Coffee beans', 'Coffee beans being roasted', ['coffee', 'beans', 'roasting', 'food'], ['lifestyle', 'moody', 'dark'], 4000, 2667, '3:2'),
  rs('sushi-plate-close-PQR456', 'Sushi plate', 'Close up of sushi plate', ['sushi', 'food', 'japanese'], ['lifestyle'], 4000, 2667, '3:2'),

  // ── Travel / Places (10) ─────────────────────────────────────
  rs('moroccan-alley-blue-STU789', 'Moroccan alley', 'Blue painted alley in Morocco', ['morocco', 'alley', 'blue', 'travel', 'authentic'], ['urban', 'vibrant'], 2667, 4000, '2:3'),
  rs('japanese-temple-VWX012', 'Japanese temple', 'Traditional Japanese temple', ['japan', 'temple', 'travel', 'traditional'], ['cinematic', 'moody'], 4000, 2667, '3:2'),
  rs('italian-village-street-YZA345', 'Italian village', 'Narrow street in an Italian village', ['italy', 'village', 'street', 'travel'], ['urban', 'lifestyle'], 4000, 2667, '3:2'),
  rs('indian-market-colorful-BCD678', 'Indian market', 'Colorful Indian spice market', ['india', 'market', 'spices', 'colorful', 'travel'], ['urban', 'vibrant'], 4000, 2667, '3:2'),
  rs('icelandic-waterfall-EFG901', 'Icelandic waterfall', 'Dramatic Icelandic waterfall', ['iceland', 'waterfall', 'nature', 'travel', 'cinematic'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  rs('mongolian-yurt-HIJ234', 'Mongolian yurt', 'Traditional yurt on Mongolian steppe', ['mongolia', 'yurt', 'travel', 'traditional', 'nature'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  rs('parisian-cafe-KLM567', 'Parisian cafe', 'Classic Parisian sidewalk cafe', ['paris', 'cafe', 'travel', 'lifestyle'], ['lifestyle', 'urban'], 4000, 2667, '3:2'),
  rs('greek-island-white-NOP890', 'Greek island', 'White buildings on a Greek island', ['greece', 'island', 'travel', 'white', 'bright'], ['bright', 'minimal'], 4000, 2667, '3:2'),
  rs('bali-rice-terrace-QRS123', 'Bali rice terrace', 'Bali rice terrace landscape', ['bali', 'rice', 'terrace', 'nature', 'travel'], ['nature', 'cinematic'], 4000, 2667, '3:2'),
  rs('african-safari-sunset-TUV456', 'African safari', 'African safari at sunset', ['africa', 'safari', 'sunset', 'travel', 'nature'], ['nature', 'cinematic'], 4000, 2667, '3:2'),

  // ── Lifestyle Moments (8) ────────────────────────────────────
  rs('hands-holding-coffee-WXY789', 'Hands holding coffee', 'Hands holding warm coffee cup', ['hands', 'coffee', 'lifestyle', 'warm'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('dog-window-car-ZAB012', 'Dog in car', 'Dog with head out of car window', ['dog', 'car', 'travel', 'pet', 'happy'], ['lifestyle', 'bright'], 4000, 2667, '3:2'),
  rs('bike-leaning-wall-CDE345', 'Bike leaning wall', 'Vintage bike leaning against wall', ['bike', 'bicycle', 'vintage', 'urban'], ['urban', 'lifestyle'], 4000, 2667, '3:2'),
  rs('open-book-coffee-FGH678', 'Book and coffee', 'Open book with coffee cup', ['book', 'coffee', 'reading', 'lifestyle'], ['lifestyle', 'minimal'], 4000, 2667, '3:2'),
  rs('bonfire-beach-night-IJK901', 'Beach bonfire', 'Bonfire on beach at night with friends', ['bonfire', 'beach', 'night', 'friends', 'lifestyle'], ['lifestyle', 'dark', 'moody'], 4000, 2667, '3:2'),
  rs('hammock-tropical-LMN234', 'Tropical hammock', 'Hammock between tropical trees', ['hammock', 'tropical', 'vacation', 'lifestyle'], ['lifestyle', 'nature', 'bright'], 4000, 2667, '3:2'),
  rs('vinyl-collection-shelf-OPQ567', 'Vinyl collection', 'Vinyl record collection on shelf', ['vinyl', 'records', 'music', 'collection'], ['lifestyle', 'moody'], 4000, 2667, '3:2'),
  rs('candle-cozy-home-RST890', 'Cozy candle', 'Lit candle in cozy home setting', ['candle', 'cozy', 'home', 'lifestyle', 'moody'], ['lifestyle', 'moody', 'dark'], 4000, 2667, '3:2'),
];
