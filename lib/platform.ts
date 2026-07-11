export type SupportedPlatform = 'amazon' | 'flipkart' | 'croma' | 'official';

const AMAZON_DOMAINS = ['amazon.in', 'amazon.com', 'amazon.co.uk'];
const OFFICIAL_DOMAINS = ['apple.com', 'samsung.com', 'nike.com'];

export function detectPlatform(inputUrl: string): SupportedPlatform | null {
  try {
    const hostname = new URL(inputUrl).hostname.replace(/^www\./, '');
    if (AMAZON_DOMAINS.some((domain) => hostname.endsWith(domain))) return 'amazon';
    if (hostname.endsWith('flipkart.com')) return 'flipkart';
    if (hostname.endsWith('croma.com')) return 'croma';
    if (OFFICIAL_DOMAINS.some((domain) => hostname.endsWith(domain))) return 'official';
    return null;
  } catch {
    return null;
  }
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
    'tag',
    'psc'
  ];

  for (const key of trackingParams) {
    url.searchParams.delete(key);
  }

  url.hash = '';
  return url.toString();
}
