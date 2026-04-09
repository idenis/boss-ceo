/**
 * BOSS Domains — TLD Pricing Database
 * Approximate yearly registration prices from major registrars
 * Prices in USD/year — updated periodically, not real-time
 */

export interface TLDPricing {
  tld: string;
  cloudflare: number | null;  // at-cost pricing
  godaddy: number | null;
  namecom: number | null;
  namecheap: number | null;
  porkbun: number | null;     // competitive pricing
  dynadot: number | null;     // good for specialty TLDs
  gandi: number | null;       // European registrar, many TLDs
}

// Prices as of 2026 — approximate, check registrar for exact current pricing
// p = porkbun, d = dynadot, g = gandi
export const TLD_PRICES: Record<string, TLDPricing> = {
  com: { tld: 'com', cloudflare: 9.15, godaddy: 12.99, namecom: 10.69, namecheap: 9.58, porkbun: 9.73, dynadot: 9.99, gandi: 12.94 },
  net: { tld: 'net', cloudflare: 10.44, godaddy: 14.99, namecom: 12.69, namecheap: 12.98, porkbun: 10.91, dynadot: 11.99, gandi: 14.94 },
  org: { tld: 'org', cloudflare: 9.93, godaddy: 12.99, namecom: 11.69, namecheap: 12.98, porkbun: 10.11, dynadot: 10.99, gandi: 12.54 },
  io: { tld: 'io', cloudflare: 33.98, godaddy: 49.99, namecom: 39.99, namecheap: 32.98, porkbun: 28.88, dynadot: 32.99, gandi: 39.00 },
  co: { tld: 'co', cloudflare: 11.31, godaddy: 15.99, namecom: 12.69, namecheap: 11.98, porkbun: 11.77, dynadot: 11.99, gandi: 25.54 },
  ai: { tld: 'ai', cloudflare: 58.00, godaddy: 79.99, namecom: 69.99, namecheap: 54.98, porkbun: 26.88, dynadot: 54.99, gandi: 73.74 },
  dev: { tld: 'dev', cloudflare: 10.11, godaddy: 16.99, namecom: 14.99, namecheap: 12.98, porkbun: 10.48, dynadot: 12.99, gandi: 15.94 },
  app: { tld: 'app', cloudflare: 11.00, godaddy: 19.99, namecom: 14.99, namecheap: 14.98, porkbun: 11.18, dynadot: 13.99, gandi: 17.94 },
  me: { tld: 'me', cloudflare: 6.18, godaddy: 9.99, namecom: 8.99, namecheap: 5.98, porkbun: 6.18, dynadot: 6.99, gandi: 19.94 },
  xyz: { tld: 'xyz', cloudflare: 1.00, godaddy: 2.99, namecom: 1.99, namecheap: 1.58, porkbun: 1.00, dynadot: 1.99, gandi: 10.74 },
  tech: { tld: 'tech', cloudflare: 5.00, godaddy: 12.99, namecom: 9.99, namecheap: 8.98, porkbun: 5.05, dynadot: 7.99, gandi: 12.54 },
  site: { tld: 'site', cloudflare: 2.50, godaddy: 4.99, namecom: 3.99, namecheap: 2.98, porkbun: 2.55, dynadot: 3.99, gandi: 12.54 },
  online: { tld: 'online', cloudflare: 3.00, godaddy: 5.99, namecom: 4.99, namecheap: 3.98, porkbun: 3.05, dynadot: 4.99, gandi: 12.54 },
  store: { tld: 'store', cloudflare: 5.00, godaddy: 9.99, namecom: 8.99, namecheap: 6.98, porkbun: 5.05, dynadot: 6.99, gandi: 12.54 },
  cloud: { tld: 'cloud', cloudflare: 6.50, godaddy: 14.99, namecom: 11.99, namecheap: 8.48, porkbun: 6.53, dynadot: 8.99, gandi: 12.94 },
  agency: { tld: 'agency', cloudflare: 8.14, godaddy: 14.99, namecom: 11.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  biz: { tld: 'biz', cloudflare: 8.14, godaddy: 14.99, namecom: 10.69, namecheap: 10.98, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  us: { tld: 'us', cloudflare: 6.50, godaddy: 11.99, namecom: 8.99, namecheap: 5.48, porkbun: 6.19, dynadot: 6.99, gandi: 10.14 },
  uk: { tld: 'uk', cloudflare: 7.00, godaddy: 9.99, namecom: 8.99, namecheap: 7.48, porkbun: 7.05, dynadot: 7.99, gandi: 10.74 },
  de: { tld: 'de', cloudflare: 5.50, godaddy: 11.99, namecom: 9.99, namecheap: 7.98, porkbun: 5.55, dynadot: 6.99, gandi: 10.14 },
  ceo: { tld: 'ceo', cloudflare: 49.00, godaddy: 89.99, namecom: 79.99, namecheap: 54.98, porkbun: 49.77, dynadot: 54.99, gandi: 89.94 },
  digital: { tld: 'digital', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  software: { tld: 'software', cloudflare: 10.00, godaddy: 24.99, namecom: 19.99, namecheap: 14.98, porkbun: 10.77, dynadot: 14.99, gandi: 24.54 },
  design: { tld: 'design', cloudflare: 10.00, godaddy: 24.99, namecom: 19.99, namecheap: 14.98, porkbun: 10.77, dynadot: 14.99, gandi: 24.54 },
  studio: { tld: 'studio', cloudflare: 8.14, godaddy: 19.99, namecom: 16.99, namecheap: 11.98, porkbun: 8.56, dynadot: 10.99, gandi: 22.54 },
  media: { tld: 'media', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 11.06, porkbun: 8.56, dynadot: 11.99, gandi: 18.54 },
  company: { tld: 'company', cloudflare: 5.00, godaddy: 9.99, namecom: 7.99, namecheap: 6.98, porkbun: 5.05, dynadot: 6.99, gandi: 12.54 },
  solutions: { tld: 'solutions', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  shop: { tld: 'shop', cloudflare: 10.00, godaddy: 19.99, namecom: 14.99, namecheap: 12.98, porkbun: 10.48, dynadot: 11.99, gandi: 22.54 },
  inc: { tld: 'inc', cloudflare: null, godaddy: 2999.99, namecom: null, namecheap: null, porkbun: null, dynadot: 2499.99, gandi: null },
  pro: { tld: 'pro', cloudflare: 7.00, godaddy: 14.99, namecom: 10.69, namecheap: 8.88, porkbun: 7.05, dynadot: 8.99, gandi: 15.94 },
  blog: { tld: 'blog', cloudflare: 7.00, godaddy: 14.99, namecom: 12.99, namecheap: 10.98, porkbun: 7.05, dynadot: 9.99, gandi: 25.54 },
  art: { tld: 'art', cloudflare: 5.00, godaddy: 14.99, namecom: 9.99, namecheap: 6.98, porkbun: 5.05, dynadot: 6.99, gandi: 12.54 },
  wiki: { tld: 'wiki', cloudflare: 8.00, godaddy: 19.99, namecom: 14.99, namecheap: 10.98, porkbun: 8.05, dynadot: 10.99, gandi: 22.54 },
  space: { tld: 'space', cloudflare: 2.00, godaddy: 4.99, namecom: 3.99, namecheap: 2.48, porkbun: 2.05, dynadot: 2.99, gandi: 12.54 },
  world: { tld: 'world', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  live: { tld: 'live', cloudflare: 6.00, godaddy: 14.99, namecom: 11.99, namecheap: 8.06, porkbun: 6.05, dynadot: 8.99, gandi: 18.54 },
  life: { tld: 'life', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 6.06, porkbun: 4.15, dynadot: 5.99, gandi: 18.54 },
  money: { tld: 'money', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 11.06, porkbun: 8.56, dynadot: 10.99, gandi: 18.54 },
  team: { tld: 'team', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 11.06, porkbun: 8.56, dynadot: 10.99, gandi: 18.54 },
  run: { tld: 'run', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 6.06, porkbun: 4.15, dynadot: 5.99, gandi: 18.54 },
  zone: { tld: 'zone', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  tools: { tld: 'tools', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 11.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  works: { tld: 'works', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  email: { tld: 'email', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 9.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  news: { tld: 'news', cloudflare: 8.14, godaddy: 14.99, namecom: 12.99, namecheap: 11.06, porkbun: 8.56, dynadot: 9.99, gandi: 18.54 },
  video: { tld: 'video', cloudflare: 8.14, godaddy: 14.99, namecom: 14.99, namecheap: 11.06, porkbun: 8.56, dynadot: 10.99, gandi: 18.54 },
  // Specialty TLDs — not on all registrars
  gg: { tld: 'gg', cloudflare: null, godaddy: null, namecom: null, namecheap: null, porkbun: 18.88, dynadot: 44.99, gandi: 68.94 },
  tv: { tld: 'tv', cloudflare: null, godaddy: 39.99, namecom: 34.99, namecheap: 32.98, porkbun: 30.88, dynadot: 32.99, gandi: 34.14 },
  cc: { tld: 'cc', cloudflare: null, godaddy: 12.99, namecom: 10.99, namecheap: 11.98, porkbun: 9.73, dynadot: 9.99, gandi: 17.94 },
  fm: { tld: 'fm', cloudflare: null, godaddy: null, namecom: null, namecheap: null, porkbun: null, dynadot: 99.99, gandi: 95.94 },
  vc: { tld: 'vc', cloudflare: null, godaddy: null, namecom: null, namecheap: null, porkbun: 34.88, dynadot: 37.99, gandi: null },
};

export function getPrice(tld: string): TLDPricing | null {
  return TLD_PRICES[tld] || null;
}

export interface RegistrarOption {
  registrar: string;
  key: string;
  price: number;
  url: string;
}

export function getAllPrices(tld: string, domain: string): RegistrarOption[] {
  const p = TLD_PRICES[tld];
  if (!p) return [];

  return [
    p.cloudflare && { registrar: 'Cloudflare', key: 'CF', price: p.cloudflare, url: `https://www.cloudflare.com/products/registrar/?domain=${domain}` },
    p.porkbun && { registrar: 'Porkbun', key: 'PB', price: p.porkbun, url: `https://porkbun.com/checkout/search?q=${domain}` },
    p.namecheap && { registrar: 'Namecheap', key: 'NC', price: p.namecheap, url: `https://www.namecheap.com/domains/registration/results/?domain=${domain}` },
    p.dynadot && { registrar: 'Dynadot', key: 'DY', price: p.dynadot, url: `https://www.dynadot.com/domain/search?domain=${domain}` },
    p.namecom && { registrar: 'Name.com', key: 'NM', price: p.namecom, url: `https://www.name.com/domain/search/${domain}` },
    p.gandi && { registrar: 'Gandi', key: 'GA', price: p.gandi, url: `https://www.gandi.net/en/domain/search?search=${domain}` },
    p.godaddy && { registrar: 'GoDaddy', key: 'GD', price: p.godaddy, url: `https://www.godaddy.com/domainsearch/find?domainToCheck=${domain}` },
  ].filter((x): x is RegistrarOption => !!x).sort((a, b) => a.price - b.price);
}

export function getCheapest(tld: string, domain?: string): RegistrarOption | null {
  const all = getAllPrices(tld, domain || '');
  return all[0] || null;
}
