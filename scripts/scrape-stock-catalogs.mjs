#!/usr/bin/env node
/**
 * scripts/scrape-stock-catalogs.mjs
 *
 * Scrapes public browse pages on Mixkit, Coverr, StockSnap, and Reshot to
 * extract real direct-download URLs for the BOSS stock media catalog.
 *
 * Usage:
 *   node scripts/scrape-stock-catalogs.mjs [--dry] [--source=mixkit]
 *
 *   --dry             Print planned fetches without making any network calls
 *   --source=<name>   Only scrape one source (mixkit | coverr | stocksnap | reshot)
 *   --limit=<n>       Override per-source entry cap (default 100)
 *
 * Output:
 *   scripts/output/scraped-{source}.json   raw verified entries
 *   lib/media/catalog/{source}-scraped.ts  TS file the app can import
 *
 * Rate-limited to 1 request per 2 seconds per host. No third-party deps —
 * pure Node 18+ fetch + regex HTML extraction.
 *
 * SAFETY: This script only reads public browse pages. It does not bypass
 * any auth, honors User-Agent identification, and can be re-run quarterly
 * to refresh the catalog. See scripts/README-stock-scraper.md.
 */

import { writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ── Config ─────────────────────────────────────────────────────── */

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, '..');

const USER_AGENT = 'BOSS-StockCatalog/1.0 (https://boss.ceo)';
const RATE_LIMIT_MS = 2000;
const DEFAULT_LIMIT = 100;
const REQUEST_TIMEOUT_MS = 15000;

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry');
const SOURCE_FILTER = (args.find(a => a.startsWith('--source=')) || '').split('=')[1] || null;
const LIMIT_OVERRIDE = parseInt(
  (args.find(a => a.startsWith('--limit=')) || '').split('=')[1] || '',
  10,
);
const PER_SOURCE_LIMIT = Number.isFinite(LIMIT_OVERRIDE) && LIMIT_OVERRIDE > 0
  ? LIMIT_OVERRIDE
  : DEFAULT_LIMIT;

const OUTPUT_JSON_DIR = join(ROOT, 'scripts', 'output');
const OUTPUT_TS_DIR = join(ROOT, 'lib', 'media', 'catalog');

/* ── Host-scoped rate limiter ───────────────────────────────────── */

const lastHitByHost = new Map();

async function politeFetch(url, init = {}) {
  if (DRY_RUN) {
    console.log(`  [dry] GET ${url}`);
    return { ok: false, status: 0, text: async () => '', dry: true };
  }

  const host = new URL(url).host;
  const last = lastHitByHost.get(host) || 0;
  const waitMs = Math.max(0, RATE_LIMIT_MS - (Date.now() - last));
  if (waitMs > 0) await sleep(waitMs);
  lastHitByHost.set(host, Date.now());

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        ...(init.headers || {}),
      },
    });
    return res;
  } finally {
    clearTimeout(timeoutId);
  }
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

/* ── HTML extraction helpers (regex-based, no DOM) ──────────────── */

function decodeEntities(s) {
  if (!s) return s;
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)));
}

function metaContent(html, propertyOrName) {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${propertyOrName}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+name=["']${propertyOrName}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${propertyOrName}["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${propertyOrName}["']`, 'i'),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) return decodeEntities(m[1]);
  }
  return null;
}

function extractH1(html) {
  const m = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!m) return null;
  return decodeEntities(m[1].replace(/<[^>]+>/g, '').trim());
}

function extractJsonLd(html) {
  const blocks = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      blocks.push(JSON.parse(m[1].trim()));
    } catch {
      // Some sites wrap in CDATA or have trailing commas — skip quietly
    }
  }
  return blocks;
}

function extractHrefs(html, pattern) {
  const out = new Set();
  const re = /href=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = decodeEntities(m[1]);
    if (pattern.test(href)) out.add(href);
  }
  return [...out];
}

function absolutize(base, href) {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

function slugFromUrl(url) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts[parts.length - 1] || parts[parts.length - 2] || u.pathname;
  } catch {
    return url.replace(/[^a-z0-9]+/gi, '-').slice(0, 80);
  }
}

/* ── Derived helpers (mirrors lib/media/types.ts) ───────────────── */

function deriveAspectRatio(width, height) {
  if (!width || !height) return 'other';
  const r = width / height;
  if (Math.abs(r - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(r - 9 / 16) < 0.05) return '9:16';
  if (Math.abs(r - 1) < 0.05) return '1:1';
  if (Math.abs(r - 4 / 5) < 0.05) return '4:5';
  if (Math.abs(r - 4 / 3) < 0.05) return '4:3';
  if (Math.abs(r - 3 / 2) < 0.05) return '3:2';
  if (Math.abs(r - 2 / 3) < 0.05) return '2:3';
  if (Math.abs(r - 21 / 9) < 0.05) return '21:9';
  return 'other';
}

function parseIsoDuration(iso) {
  if (!iso || typeof iso !== 'string') return undefined;
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
  if (!m) return undefined;
  const h = parseInt(m[1] || '0', 10);
  const min = parseInt(m[2] || '0', 10);
  const s = parseFloat(m[3] || '0');
  return h * 3600 + min * 60 + s;
}

/* ── Mixkit ─────────────────────────────────────────────────────── */

const MIXKIT_CATEGORIES = [
  'abstract',
  'business',
  'nature',
  'technology',
  'city',
  'people',
  'lifestyle',
  'food',
  'sports',
  'space',
];

async function scrapeMixkit(limit) {
  console.log('[mixkit] start');
  const detailUrls = new Set();

  for (const cat of MIXKIT_CATEGORIES) {
    if (detailUrls.size >= limit) break;
    const url = `https://mixkit.co/free-stock-video/${cat}/`;
    console.log(`[mixkit] category ${cat}`);
    const res = await politeFetch(url);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();
    const links = extractHrefs(html, /\/free-stock-video\/[a-z0-9-]+-\d+\/?$/i);
    for (const link of links) {
      detailUrls.add(absolutize('https://mixkit.co', link));
      if (detailUrls.size >= limit) break;
    }
  }

  console.log(`[mixkit] ${detailUrls.size} detail URLs discovered`);
  const entries = [];

  for (const detailUrl of [...detailUrls].slice(0, limit)) {
    const res = await politeFetch(detailUrl);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();

    const ogVideo = metaContent(html, 'og:video') || metaContent(html, 'og:video:url');
    const ogImage = metaContent(html, 'og:image');
    const title = extractH1(html) || metaContent(html, 'og:title') || '';

    let width = 1920;
    let height = 1080;
    let durationSec;

    const ogW = parseInt(metaContent(html, 'og:video:width') || '', 10);
    const ogH = parseInt(metaContent(html, 'og:video:height') || '', 10);
    if (Number.isFinite(ogW)) width = ogW;
    if (Number.isFinite(ogH)) height = ogH;

    for (const block of extractJsonLd(html)) {
      const nodes = Array.isArray(block) ? block : [block];
      for (const node of nodes) {
        if (node && (node['@type'] === 'VideoObject' || node['@type'] === 'Video')) {
          if (node.width) width = parseInt(node.width, 10) || width;
          if (node.height) height = parseInt(node.height, 10) || height;
          const dur = parseIsoDuration(node.duration);
          if (dur) durationSec = dur;
        }
      }
    }

    const nativeId = slugFromUrl(detailUrl);
    const tags = nativeId
      .replace(/-\d+$/, '')
      .split('-')
      .filter(Boolean)
      .slice(0, 8);

    if (!ogVideo || !ogImage) continue;

    entries.push({
      nativeId,
      title: title || nativeId.replace(/-/g, ' '),
      tags,
      width,
      height,
      durationSec,
      thumbnailUrl: ogImage,
      downloadUrl: ogVideo,
      sourceUrl: detailUrl,
      attribution: { required: false, licenseName: 'Mixkit Stock Video Free License' },
      license: 'free-commercial',
      type: 'video',
    });
  }

  console.log(`[mixkit] extracted ${entries.length} verified entries`);
  return entries;
}

/* ── Coverr ─────────────────────────────────────────────────────── */

const COVERR_CATEGORIES = [
  'nature',
  'technology',
  'business',
  'lifestyle',
  'abstract',
  'food',
  'travel',
  'fitness',
];

async function scrapeCoverr(limit) {
  console.log('[coverr] start');
  const detailUrls = new Set();

  // Home page typically lists many videos
  const homeRes = await politeFetch('https://coverr.co');
  if (!DRY_RUN && homeRes.ok) {
    const html = await homeRes.text();
    const links = extractHrefs(html, /^\/videos\/[a-z0-9-]+$/i);
    for (const link of links) {
      detailUrls.add(absolutize('https://coverr.co', link));
      if (detailUrls.size >= limit) break;
    }
  }

  for (const cat of COVERR_CATEGORIES) {
    if (detailUrls.size >= limit) break;
    const url = `https://coverr.co/s/${cat}`;
    console.log(`[coverr] category ${cat}`);
    const res = await politeFetch(url);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();
    const links = extractHrefs(html, /^\/videos\/[a-z0-9-]+$/i);
    for (const link of links) {
      detailUrls.add(absolutize('https://coverr.co', link));
      if (detailUrls.size >= limit) break;
    }
  }

  console.log(`[coverr] ${detailUrls.size} detail URLs discovered`);
  const entries = [];

  for (const detailUrl of [...detailUrls].slice(0, limit)) {
    const res = await politeFetch(detailUrl);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();

    // Coverr pages carry a <video> with <source src="...mp4">
    const sourceMatch = html.match(/<source[^>]+src=["']([^"']+\.mp4[^"']*)["']/i);
    const posterMatch = html.match(/<video[^>]+poster=["']([^"']+)["']/i);
    let mp4 = sourceMatch ? decodeEntities(sourceMatch[1]) : null;
    let poster = posterMatch ? decodeEntities(posterMatch[1]) : null;

    // Fallback to OG meta
    if (!mp4) mp4 = metaContent(html, 'og:video') || metaContent(html, 'og:video:url');
    if (!poster) poster = metaContent(html, 'og:image');

    const title = extractH1(html) || metaContent(html, 'og:title') || '';

    let width = 1920;
    let height = 1080;
    let durationSec;
    for (const block of extractJsonLd(html)) {
      const nodes = Array.isArray(block) ? block : [block];
      for (const node of nodes) {
        if (node && (node['@type'] === 'VideoObject' || node['@type'] === 'Video')) {
          if (node.width) width = parseInt(node.width, 10) || width;
          if (node.height) height = parseInt(node.height, 10) || height;
          const dur = parseIsoDuration(node.duration);
          if (dur) durationSec = dur;
        }
      }
    }

    const nativeId = slugFromUrl(detailUrl);
    const tags = nativeId.split('-').filter(Boolean).slice(0, 8);

    if (!mp4 || !poster) continue;

    entries.push({
      nativeId,
      title: title || nativeId.replace(/-/g, ' '),
      tags,
      width,
      height,
      durationSec,
      thumbnailUrl: poster,
      downloadUrl: mp4,
      sourceUrl: detailUrl,
      attribution: { required: false, licenseName: 'Coverr License' },
      license: 'free-commercial',
      type: 'video',
    });
  }

  console.log(`[coverr] extracted ${entries.length} verified entries`);
  return entries;
}

/* ── StockSnap ──────────────────────────────────────────────────── */

const STOCKSNAP_CATEGORIES = [
  'nature',
  'business',
  'technology',
  'people',
  'abstract',
  'food',
  'city',
  'travel',
  'lifestyle',
  'work',
];

async function scrapeStockSnap(limit) {
  console.log('[stocksnap] start');
  const detailUrls = new Set();

  for (const cat of STOCKSNAP_CATEGORIES) {
    if (detailUrls.size >= limit) break;
    const url = `https://stocksnap.io/search/${cat}`;
    console.log(`[stocksnap] category ${cat}`);
    const res = await politeFetch(url);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();
    const links = extractHrefs(html, /^\/photo\/[a-z0-9-]+\/?$/i);
    for (const link of links) {
      detailUrls.add(absolutize('https://stocksnap.io', link));
      if (detailUrls.size >= limit) break;
    }
  }

  console.log(`[stocksnap] ${detailUrls.size} detail URLs discovered`);
  const entries = [];

  for (const detailUrl of [...detailUrls].slice(0, limit)) {
    const res = await politeFetch(detailUrl);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();

    // Download URL: StockSnap detail pages link to a download CDN URL
    const dlMatch =
      html.match(/href=["']([^"']*cdn\.stocksnap\.io[^"']+\.jpg[^"']*)["']/i) ||
      html.match(/<a[^>]+class=["'][^"']*download[^"']*["'][^>]+href=["']([^"']+)["']/i);
    let downloadUrl = dlMatch ? decodeEntities(dlMatch[1]) : null;
    if (!downloadUrl) downloadUrl = metaContent(html, 'og:image');

    const thumbnailUrl = metaContent(html, 'og:image') || downloadUrl;
    const title = extractH1(html) || metaContent(html, 'og:title') || '';

    let width = 0;
    let height = 0;
    for (const block of extractJsonLd(html)) {
      const nodes = Array.isArray(block) ? block : [block];
      for (const node of nodes) {
        if (node && (node['@type'] === 'ImageObject' || node['@type'] === 'Photograph')) {
          if (node.width) width = parseInt(node.width, 10) || width;
          if (node.height) height = parseInt(node.height, 10) || height;
        }
      }
    }
    const ogW = parseInt(metaContent(html, 'og:image:width') || '', 10);
    const ogH = parseInt(metaContent(html, 'og:image:height') || '', 10);
    if (!width && Number.isFinite(ogW)) width = ogW;
    if (!height && Number.isFinite(ogH)) height = ogH;
    if (!width) width = 4000;
    if (!height) height = 2667;

    // Tags: look for tag links in the page
    const tagLinks = extractHrefs(html, /^\/search\/[a-z0-9-]+$/i)
      .map(h => h.split('/').pop())
      .filter(Boolean)
      .slice(0, 8);

    const nativeId = slugFromUrl(detailUrl);

    if (!downloadUrl || !thumbnailUrl) continue;

    entries.push({
      nativeId,
      title: title || nativeId.replace(/-/g, ' '),
      tags: tagLinks.length ? tagLinks : nativeId.split('-').slice(0, 5),
      width,
      height,
      thumbnailUrl,
      downloadUrl,
      sourceUrl: detailUrl,
      attribution: { required: false, licenseName: 'CC0' },
      license: 'cc0',
      type: 'photo',
    });
  }

  console.log(`[stocksnap] extracted ${entries.length} verified entries`);
  return entries;
}

/* ── Reshot ─────────────────────────────────────────────────────── */

const RESHOT_CATEGORIES = [
  'work',
  'nature',
  'people',
  'technology',
  'business',
  'lifestyle',
  'food',
  'travel',
];

async function scrapeReshot(limit) {
  console.log('[reshot] start');
  const detailUrls = new Set();

  for (const cat of RESHOT_CATEGORIES) {
    if (detailUrls.size >= limit) break;
    const url = `https://www.reshot.com/free-stock-photos/category/${cat}/`;
    console.log(`[reshot] category ${cat}`);
    const res = await politeFetch(url);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();
    const links = extractHrefs(html, /^\/free-stock-photos\/[a-z0-9-]+\/?$/i);
    for (const link of links) {
      detailUrls.add(absolutize('https://www.reshot.com', link));
      if (detailUrls.size >= limit) break;
    }
  }

  console.log(`[reshot] ${detailUrls.size} detail URLs discovered`);
  const entries = [];

  for (const detailUrl of [...detailUrls].slice(0, limit)) {
    const res = await politeFetch(detailUrl);
    if (DRY_RUN || !res.ok) continue;
    const html = await res.text();

    const ogImage = metaContent(html, 'og:image');
    const title = extractH1(html) || metaContent(html, 'og:title') || '';

    // Reshot exposes a download URL on an <a> button — fall back to og:image
    const dlMatch =
      html.match(/href=["']([^"']+reshot[^"']*\.jpg[^"']*)["'][^>]*download/i) ||
      html.match(/data-download-url=["']([^"']+)["']/i);
    const downloadUrl = dlMatch ? decodeEntities(dlMatch[1]) : ogImage;

    let width = 0;
    let height = 0;
    const ogW = parseInt(metaContent(html, 'og:image:width') || '', 10);
    const ogH = parseInt(metaContent(html, 'og:image:height') || '', 10);
    if (Number.isFinite(ogW)) width = ogW;
    if (Number.isFinite(ogH)) height = ogH;
    for (const block of extractJsonLd(html)) {
      const nodes = Array.isArray(block) ? block : [block];
      for (const node of nodes) {
        if (node && (node['@type'] === 'ImageObject' || node['@type'] === 'Photograph')) {
          if (node.width) width = parseInt(node.width, 10) || width;
          if (node.height) height = parseInt(node.height, 10) || height;
        }
      }
    }
    if (!width) width = 4000;
    if (!height) height = 2667;

    const nativeId = slugFromUrl(detailUrl);
    const tags = nativeId.split('-').filter(Boolean).slice(0, 8);

    if (!downloadUrl || !ogImage) continue;

    entries.push({
      nativeId,
      title: title || nativeId.replace(/-/g, ' '),
      tags,
      width,
      height,
      thumbnailUrl: ogImage,
      downloadUrl,
      sourceUrl: detailUrl,
      attribution: { required: false, licenseName: 'Reshot Free License' },
      license: 'free-commercial',
      type: 'photo',
    });
  }

  console.log(`[reshot] extracted ${entries.length} verified entries`);
  return entries;
}

/* ── Freepik ────────────────────────────────────────────────────── */
/*
 * Freepik aggressively blocks bots (403 + Cloudflare). There is no stable
 * anonymous browse route. We intentionally do NOT scrape Freepik here.
 * A future Browserbase-backed fetch can add it later (see README).
 */
function freepikNote() {
  console.log(
    '[freepik] SKIPPED — Freepik blocks direct scrapers. Use Browserbase or a manual catalog.',
  );
  return [];
}

/* ── TS emitter ─────────────────────────────────────────────────── */

function toTsLiteral(value, indent = 0) {
  const pad = '  '.repeat(indent);
  if (value === null || value === undefined) return 'undefined';
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const inner = value.map(v => pad + '  ' + toTsLiteral(v, indent + 1)).join(',\n');
    return `[\n${inner},\n${pad}]`;
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).filter(k => value[k] !== undefined);
    if (keys.length === 0) return '{}';
    const inner = keys
      .map(k => `${pad}  ${JSON.stringify(k)}: ${toTsLiteral(value[k], indent + 1)}`)
      .join(',\n');
    return `{\n${inner},\n${pad}}`;
  }
  return 'undefined';
}

function buildStockAsset(source, entry) {
  return {
    id: `${source}:${entry.nativeId}`,
    source,
    nativeId: entry.nativeId,
    type: entry.type,
    title: entry.title,
    tags: entry.tags || [],
    ...(entry.durationSec ? { durationSec: entry.durationSec } : {}),
    width: entry.width,
    height: entry.height,
    aspectRatio: deriveAspectRatio(entry.width, entry.height),
    thumbnailUrl: entry.thumbnailUrl,
    downloadUrl: entry.downloadUrl,
    attribution: entry.attribution,
    license: entry.license,
    sourceUrl: entry.sourceUrl,
  };
}

function emitTsFile(source, entries, scrapedAt) {
  const constName = `${source.toUpperCase()}_SCRAPED`;
  const assets = entries.map(e => buildStockAsset(source, e));
  const body = assets.map(a => '  ' + toTsLiteral(a, 1)).join(',\n');

  return `/**
 * @module lib/media/catalog/${source}-scraped
 * @description AUTO-GENERATED by scripts/scrape-stock-catalogs.mjs
 *
 * Last scraped: ${scrapedAt}
 * Entries: ${entries.length}
 *
 * Do not edit by hand. Re-run:
 *   node scripts/scrape-stock-catalogs.mjs --source=${source}
 */

import type { StockAsset } from '../types';

export const ${constName}: StockAsset[] = [
${body},
];
`;
}

/* ── IO ─────────────────────────────────────────────────────────── */

async function ensureDir(path) {
  if (!existsSync(path)) {
    await mkdir(path, { recursive: true });
  }
}

async function writeSourceOutputs(source, entries) {
  const scrapedAt = new Date().toISOString();

  // Sort for idempotency
  const sorted = [...entries].sort((a, b) => a.nativeId.localeCompare(b.nativeId));

  await ensureDir(OUTPUT_JSON_DIR);
  await ensureDir(OUTPUT_TS_DIR);

  const jsonPath = join(OUTPUT_JSON_DIR, `scraped-${source}.json`);
  const tsPath = join(OUTPUT_TS_DIR, `${source}-scraped.ts`);

  const jsonPayload = {
    source,
    scrapedAt,
    count: sorted.length,
    entries: sorted,
  };

  if (DRY_RUN) {
    console.log(`  [dry] would write ${jsonPath} (${sorted.length} entries)`);
    console.log(`  [dry] would write ${tsPath}`);
    return;
  }

  await writeFile(jsonPath, JSON.stringify(jsonPayload, null, 2) + '\n', 'utf8');
  await writeFile(tsPath, emitTsFile(source, sorted, scrapedAt), 'utf8');
  console.log(`  wrote ${jsonPath}`);
  console.log(`  wrote ${tsPath}`);
}

/* ── Main ───────────────────────────────────────────────────────── */

const SOURCES = {
  mixkit: scrapeMixkit,
  coverr: scrapeCoverr,
  stocksnap: scrapeStockSnap,
  reshot: scrapeReshot,
  freepik: async () => freepikNote(),
};

async function main() {
  console.log('BOSS stock catalog scraper');
  console.log(`  dry-run: ${DRY_RUN}`);
  console.log(`  source filter: ${SOURCE_FILTER || '(all)'}`);
  console.log(`  per-source limit: ${PER_SOURCE_LIMIT}`);
  console.log(`  user-agent: ${USER_AGENT}`);
  console.log(`  rate limit: 1 req / ${RATE_LIMIT_MS}ms per host`);
  console.log('');

  const sourceNames = SOURCE_FILTER
    ? [SOURCE_FILTER].filter(s => s in SOURCES)
    : ['mixkit', 'coverr', 'stocksnap', 'reshot'];

  if (SOURCE_FILTER && !(SOURCE_FILTER in SOURCES)) {
    console.error(`Unknown source: ${SOURCE_FILTER}`);
    console.error(`Valid: ${Object.keys(SOURCES).join(', ')}`);
    process.exit(1);
  }

  const summary = {};
  for (const name of sourceNames) {
    try {
      const entries = await SOURCES[name](PER_SOURCE_LIMIT);
      summary[name] = entries.length;
      if (entries.length > 0) {
        await writeSourceOutputs(name, entries);
      }
    } catch (err) {
      console.error(`[${name}] ERROR:`, err && err.message ? err.message : err);
      summary[name] = `error: ${err && err.message ? err.message : 'unknown'}`;
    }
  }

  console.log('');
  console.log('── summary ──');
  for (const [name, count] of Object.entries(summary)) {
    console.log(`  ${name.padEnd(10)} ${count}`);
  }
  console.log('');
  console.log('Done.');
}

main().catch(err => {
  console.error('FATAL:', err);
  process.exit(1);
});
