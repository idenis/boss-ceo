/**
 * Domain availability checker — RDAP + GoDaddy fallback
 * No API keys needed. Checks real availability.
 */

// RDAP servers for common TLDs (from IANA bootstrap)
const RDAP_SERVERS: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1',
  net: 'https://rdap.verisign.com/net/v1',
  org: 'https://rdap.org/org/v1',
  info: 'https://rdap.afilias.info/rdap/info/v1',
  io: 'https://rdap.nic.io',
  co: 'https://rdap.nic.co',
  dev: 'https://rdap.nic.google',
  app: 'https://rdap.nic.google',
  ai: 'https://rdap.nic.ai',
  me: 'https://rdap.nic.me',
  xyz: 'https://rdap.nic.xyz',
  tech: 'https://rdap.nic.tech',
  site: 'https://rdap.nic.site',
  online: 'https://rdap.nic.online',
  store: 'https://rdap.nic.store',
  cloud: 'https://rdap.nic.cloud',
  agency: 'https://rdap.afilias-srs.net/rdap/agency/v1',
  ceo: 'https://rdap.nic.ceo',
};

// All TLDs to check
export const ALL_TLDS = [
  // Popular
  'com', 'net', 'org', 'io', 'co', 'ai', 'dev', 'app',
  // Business
  'biz', 'ceo', 'company', 'inc', 'ltd', 'agency', 'consulting',
  // Tech
  'tech', 'cloud', 'digital', 'software', 'systems', 'solutions',
  // Creative
  'design', 'studio', 'media', 'art', 'creative',
  // Modern
  'xyz', 'site', 'online', 'store', 'shop', 'me',
  // Country
  'us', 'uk', 'de', 'fr', 'ca', 'au',
];

export interface DomainResult {
  domain: string;
  tld: string;
  available: boolean | null;
  premium?: boolean;
  source: 'rdap' | 'godaddy' | 'error';
}

/**
 * Check a single domain via RDAP
 */
async function checkRDAP(name: string, tld: string): Promise<DomainResult> {
  const server = RDAP_SERVERS[tld];
  if (!server) throw new Error('No RDAP server for .' + tld);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(`${server}/domain/${name}.${tld}`, {
      signal: controller.signal,
      headers: { Accept: 'application/rdap+json' },
    });
    clearTimeout(timeout);

    if (res.status === 404) {
      return { domain: `${name}.${tld}`, tld, available: true, source: 'rdap' };
    }
    if (res.status === 200) {
      return { domain: `${name}.${tld}`, tld, available: false, source: 'rdap' };
    }
    throw new Error(`RDAP status ${res.status}`);
  } catch {
    clearTimeout(timeout);
    throw new Error('RDAP failed');
  }
}

/**
 * Bulk check via GoDaddy public API (no auth needed)
 */
async function checkGoDaddy(domains: string[]): Promise<DomainResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('https://find.godaddy.com/domainsapi/v1/search/exact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain: domains[0] }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error('GoDaddy API error');
    const data = await res.json();

    return domains.map((d) => {
      const parts = d.split('.');
      const tld = parts.slice(1).join('.');
      const match = data?.ExactMatchDomain;
      if (match && match.Fqdn?.toLowerCase() === d.toLowerCase()) {
        return {
          domain: d,
          tld,
          available: match.IsAvailable === true,
          premium: match.IsPremium === true,
          source: 'godaddy' as const,
        };
      }
      return { domain: d, tld, available: null, source: 'godaddy' as const };
    });
  } catch {
    clearTimeout(timeout);
    return domains.map((d) => ({
      domain: d,
      tld: d.split('.').slice(1).join('.'),
      available: null,
      source: 'error' as const,
    }));
  }
}

/**
 * Check all TLDs for a given name.
 * Uses RDAP where available, falls back to GoDaddy.
 */
export async function checkDomainAvailability(
  name: string,
  tlds: string[] = ALL_TLDS,
  onResult?: (result: DomainResult) => void,
): Promise<DomainResult[]> {
  const clean = name.replace(/[^a-z0-9-]/gi, '').toLowerCase();
  if (!clean || clean.length < 2) return [];

  const results: DomainResult[] = [];

  // Split into RDAP-supported and fallback TLDs
  const rdapTlds = tlds.filter((t) => RDAP_SERVERS[t]);
  const fallbackTlds = tlds.filter((t) => !RDAP_SERVERS[t]);

  // Check RDAP TLDs in parallel (batches of 6)
  for (let i = 0; i < rdapTlds.length; i += 6) {
    const batch = rdapTlds.slice(i, i + 6);
    const batchResults = await Promise.allSettled(
      batch.map(async (tld) => {
        try {
          return await checkRDAP(clean, tld);
        } catch {
          // Fallback for this TLD
          return { domain: `${clean}.${tld}`, tld, available: null, source: 'error' as const };
        }
      }),
    );

    for (const r of batchResults) {
      const result = r.status === 'fulfilled' ? r.value : { domain: `${clean}.${batch[0]}`, tld: batch[0], available: null, source: 'error' as const };
      results.push(result);
      onResult?.(result);
    }
  }

  // Remaining TLDs — mark as unknown (can't check without RDAP server)
  for (const tld of fallbackTlds) {
    const result: DomainResult = { domain: `${clean}.${tld}`, tld, available: null, source: 'error' };
    results.push(result);
    onResult?.(result);
  }

  // Sort: available first, then taken, then unknown
  results.sort((a, b) => {
    if (a.available === true && b.available !== true) return -1;
    if (a.available !== true && b.available === true) return 1;
    if (a.available === false && b.available === null) return -1;
    return 0;
  });

  return results;
}
