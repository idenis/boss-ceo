import { NextRequest, NextResponse } from 'next/server';

// RDAP servers — 100+ TLDs from IANA bootstrap (grouped by provider)
const V = 'https://rdap.verisign.com'; // Verisign
const G = 'https://pubapi.registry.google/rdap/'; // Google
const D = 'https://rdap.identitydigital.services/rdap/'; // Identity Digital (Donuts)
const C = 'https://rdap.centralnic.com/'; // CentralNic

const RDAP_SERVERS: Record<string, string> = {
  // Verisign
  com: V+'/com/v1', net: V+'/net/v1',
  // Google
  dev: G, app: G, page: G, how: G, soy: G, new: G, day: G, foo: G, ads: G, mov: G, nexus: G, dad: G, phd: G, prof: G, esq: G, rsvp: G, fly: G, ing: G, meme: G, zip: G,
  // Identity Digital (Donuts) — largest provider
  agency: D, academy: D, accountants: D, actor: D, apartments: D, associates: D, audio: D, band: D, bar: D, bike: D, bingo: D, boutique: D, builders: D, business: D, cab: D, cafe: D, camera: D, camp: D, capital: D, cards: D, care: D, careers: D, cash: D, catering: D, center: D, chat: D, cheap: D, church: D, city: D, claims: D, cleaning: D, clinic: D, clothing: D, coach: D, codes: D, coffee: D, community: D, company: D, computer: D, condos: D, construction: D, consulting: D, contractors: D, cool: D, coupons: D, credit: D, dance: D, dating: D, deals: D, delivery: D, dental: D, design: D, diamonds: D, digital: D, direct: D, directory: D, discount: D, doctor: D, dog: D, domains: D, education: D, email: D, energy: D, engineering: D, enterprises: D, equipment: D, estate: D, events: D, exchange: D, expert: D, exposed: D, express: D, fail: D, fan: D, farm: D, finance: D, financial: D, fish: D, fitness: D, flights: D, florist: D, football: D, foundation: D, fund: D, furniture: D, futbol: D, gallery: D, games: D, gifts: D, glass: D, global: D, gold: D, golf: D, graphics: D, gratis: D, green: D, gripe: D, group: D, guide: D, guru: D, healthcare: D, hockey: D, holdings: D, holiday: D, house: D, immo: D, industries: D, institute: D, insure: D, international: D, investments: D, jewelry: D, kitchen: D, land: D, lawyer: D, lease: D, legal: D, life: D, lighting: D, limited: D, limo: D, live: D, loans: D, ltd: D, maison: D, management: D, market: D, marketing: D, mba: D, media: D, memorial: D, money: D, mortgage: D, network: D, news: D, ninja: D, partners: D, parts: D, photography: D, photos: D, pictures: D, pizza: D, place: D, plumbing: D, plus: D, productions: D, properties: D, pub: D, recipes: D, rehab: D, reisen: D, rentals: D, repair: D, report: D, restaurant: D, reviews: D, rocks: D, run: D, salon: D, sarl: D, school: D, schule: D, services: D, shoes: D, shopping: D, show: D, singles: D, soccer: D, social: D, software: D, solar: D, solutions: D, studio: D, style: D, supplies: D, supply: D, support: D, surgery: D, systems: D, tax: D, team: D, technology: D, tennis: D, theater: D, tips: D, tires: D, today: D, tools: D, tours: D, town: D, toys: D, training: D, university: D, vacations: D, ventures: D, vet: D, viajes: D, video: D, villas: D, vision: D, voyage: D, watch: D, wine: D, works: D, world: D, wtf: D, zone: D,
  // CentralNic
  art: C+'art/', ceo: C+'ceo/', fans: C+'fans/', feedback: C+'feedback/', host: C+'host/', icu: C+'icu/', ink: C+'ink/', love: C+'love/', monster: C+'monster/', observer: C+'observer/', online: C+'online/', press: C+'press/', rent: C+'rent/', site: C+'site/', space: C+'space/', store: C+'store/', tech: C+'tech/', website: C+'website/', wiki: C+'wiki/', xyz: C+'xyz/',
  // Other major registries
  org: 'https://rdap.org/org/v1',
  info: 'https://rdap.afilias.info/rdap/info/v1',
  io: 'https://rdap.nic.io',
  co: 'https://rdap.nic.co',
  ai: 'https://rdap.nic.ai',
  me: 'https://rdap.nic.me',
  biz: 'https://rdap.nic.biz',
  cloud: 'https://rdap.nic.cloud',
  shop: 'https://rdap.nic.shop',
  inc: 'https://rdap.nic.inc',
  pro: 'https://rdap.nic.pro',
  blog: 'https://rdap.nic.blog',
  // Country codes
  us: 'https://rdap.nic.us',
  uk: 'https://rdap.nominet.uk/uk',
  de: 'https://rdap.denic.de',
  fr: 'https://rdap.nic.fr',
  ca: 'https://rdap.ca.fury.ca/rdap',
  au: 'https://rdap.auda.org.au',
  nl: 'https://rdap.sidn.nl',
  br: 'https://rdap.registro.br',
  mx: 'https://rdap.mx/',
  jp: 'https://rdap.jprs.jp/rdap/',
  in: 'https://rdap.registry.in/rdap/',
  za: 'https://rdap.registry.net.za/rdap/',
};

async function checkRDAP(name: string, tld: string): Promise<{ domain: string; tld: string; available: boolean | null; source: string }> {
  const server = RDAP_SERVERS[tld];
  if (!server) return { domain: `${name}.${tld}`, tld, available: null, source: 'no-rdap' };

  // Try up to 2 attempts with 8s timeout
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${server}/domain/${name}.${tld}`, {
        signal: controller.signal,
        headers: { Accept: 'application/rdap+json' },
      });
      clearTimeout(timeout);

      if (res.status === 200) {
        // Domain exists — verify by checking response body for registration data
        try {
          const body = await res.json();
          // If it has a handle, name, or events — it's definitely registered
          if (body.handle || body.ldhName || body.events?.length > 0) {
            return { domain: `${name}.${tld}`, tld, available: false, source: 'rdap' };
          }
        } catch { /* json parse failed — still treat as taken */ }
        return { domain: `${name}.${tld}`, tld, available: false, source: 'rdap' };
      }

      if (res.status === 404) {
        // 404 could mean available OR server error — check body
        try {
          const body = await res.text();
          // If body mentions "not found" or is empty — likely available
          if (!body || body.includes('not found') || body.includes('No match') || body.length < 50) {
            return { domain: `${name}.${tld}`, tld, available: true, source: 'rdap' };
          }
        } catch { /* */ }
        // Conservative: mark as unknown rather than falsely available
        return { domain: `${name}.${tld}`, tld, available: null, source: 'rdap-uncertain' };
      }

      if (res.status === 429) return { domain: `${name}.${tld}`, tld, available: null, source: 'rdap-ratelimit' };
      return { domain: `${name}.${tld}`, tld, available: null, source: `rdap-${res.status}` };
    } catch {
      if (attempt === 1) return { domain: `${name}.${tld}`, tld, available: null, source: 'rdap-timeout' };
      // Brief pause before retry
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return { domain: `${name}.${tld}`, tld, available: null, source: 'rdap-timeout' };
}

// Allow longer execution for all the RDAP checks
export const maxDuration = 30;

export async function GET(request: NextRequest) {
  const name = request.nextUrl.searchParams.get('name');
  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'name parameter required (min 2 chars)' }, { status: 400 });
  }

  const clean = name.replace(/[^a-z0-9-]/gi, '').toLowerCase();
  const tlds = Object.keys(RDAP_SERVERS);

  // Check all TLDs in parallel (batches of 4 with delay to avoid rate limiting)
  const results: { domain: string; tld: string; available: boolean | null; source: string }[] = [];
  for (let i = 0; i < tlds.length; i += 4) {
    const batch = tlds.slice(i, i + 4);
    if (i > 0) await new Promise((r) => setTimeout(r, 200)); // 200ms between batches
    const batchResults = await Promise.allSettled(
      batch.map((tld) => checkRDAP(clean, tld)),
    );
    for (let j = 0; j < batchResults.length; j++) {
      const r = batchResults[j];
      let result = r.status === 'fulfilled' ? r.value : { domain: `${clean}.${batch[j]}`, tld: batch[j], available: null, source: 'error' };

      // DNS verification: if RDAP says available, double-check with DNS
      if (result.available === true) {
        try {
          const dnsRes = await fetch(`https://dns.google/resolve?name=${result.domain}&type=A`, { signal: AbortSignal.timeout(3000) });
          if (dnsRes.ok) {
            const dns = await dnsRes.json();
            if (dns.Answer && dns.Answer.length > 0) {
              // Domain resolves — it's taken, RDAP was wrong
              result = { ...result, available: false, source: 'dns-override' };
            }
          }
        } catch { /* DNS check failed — keep RDAP result */ }
      }

      results.push(result);
    }
  }

  // Sort: available first
  results.sort((a, b) => {
    if (a.available === true && b.available !== true) return -1;
    if (a.available !== true && b.available === true) return 1;
    if (a.available === false && b.available === null) return -1;
    return 0;
  });

  return NextResponse.json({ name: clean, total: results.length, results });
}
