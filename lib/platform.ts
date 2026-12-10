export type SupportedPlatform =
  | 'amazon'
  | 'flipkart'
  | 'croma'
  | 'reliancedigital'
  | 'official';

export const PLATFORM_DOMAINS: Record<SupportedPlatform, string[]> = {
  amazon: ['amazon.in', 'amazon.com', 'amazon.co.uk'],
  flipkart: ['flipkart.com'],
  croma: ['croma.com'],
  reliancedigital: ['reliancedigital.in'],
  official: ['apple.com', 'samsung.com', 'nike.com', 'sony.co.in'],
};

export const STORE_DISPLAY_LIST = [
  { id: 'amazon', name: 'Amazon', domains: ['amazon.in', 'amazon.com', 'amazon.co.uk'] },
  { id: 'flipkart', name: 'Flipkart', domains: ['flipkart.com'] },
  { id: 'croma', name: 'Croma', domains: ['croma.com'] },
  { id: 'reliancedigital', name: 'Reliance Digital', domains: ['reliancedigital.in'] },
  { id: 'official', name: 'Brand Stores', domains: ['apple.com', 'samsung.com', 'nike.com', 'sony.co.in'] },
] as const;

export function isDomainMatch(hostname: string, domain: string): boolean {
  const clean = hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  return clean === domain || clean.endsWith(`.${domain}`);
}

export function detectPlatform(inputUrl: string): SupportedPlatform | null {
  try {
    const parsed = new URL(inputUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const hostname = parsed.hostname;
    for (const [platform, domains] of Object.entries(PLATFORM_DOMAINS) as Array<
      [SupportedPlatform, string[]]
    >) {
      if (domains.some((domain) => isDomainMatch(hostname, domain))) {
        return platform;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }

  // IPv4 literal check (private/loopback/link-local/metadata ranges)
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  return false;
}

export function normalizeProductUrl(inputUrl: string): string {
  const url = new URL(inputUrl);
  const trackingParams = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_term',
    'utm_content',
    'ref',
    'ref_',
    'tag',
    'psc',
    'pf_rd_p',
    'pf_rd_r',
    'pd_rd_w',
    'pd_rd_r',
    'qid',
    'sr',
    'keywords',
    'affid',
    'otracker',
    'ssid',
  ];

  for (const key of trackingParams) {
    url.searchParams.delete(key);
  }

  url.hash = '';

  // Canonicalize Amazon product URLs to /dp/<ASIN>
  if (detectPlatform(url.toString()) === 'amazon') {
    const asinMatch = url.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (asinMatch) {
      url.pathname = `/dp/${asinMatch[1].toUpperCase()}`;
      url.search = '';
    }
  }

  return url.toString();
}
