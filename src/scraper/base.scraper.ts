import * as cheerio from 'cheerio';
import { isDomainMatch } from '@/lib/platform';

export interface ScrapedProductData {
  title: string;
  currentPrice: number;
  originalPrice?: number;
  currency: string;
  availability: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER' | 'UNKNOWN';
  imageUrl?: string;
  externalId?: string;
  canonicalUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface ScraperContext {
  url: string;
  normalizedUrl: string;
  proxyUrl?: string;
  userAgent: string;
  timeoutMs: number;
}

const FREE_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
];

function iterJsonLdNodes(node: unknown): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  if (Array.isArray(node)) {
    for (const item of node) out.push(...iterJsonLdNodes(item));
  } else if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj['@graph']) {
      out.push(...iterJsonLdNodes(obj['@graph']));
    }
    out.push(obj);
  }
  return out;
}

export abstract class BaseScraper {
  abstract readonly platformName: string;
  abstract readonly supportedDomains: string[];

  canHandle(url: string): boolean {
    try {
      const hostname = new URL(url).hostname;
      return this.supportedDomains.some((domain) => isDomainMatch(hostname, domain));
    } catch {
      return false;
    }
  }

  async scrape(context: ScraperContext): Promise<ScrapedProductData> {
    const html = await this.fetchHtml(context);
    const $ = cheerio.load(html);

    const jsonLdData = this.extractJsonLd($);
    const metaTagData = this.extractMetaTags($);
    const domData = await this.parseDom($, context);

    return this.mergeScrapedData(domData, jsonLdData || metaTagData);
  }

  protected async fetchHtml(context: ScraperContext): Promise<string> {
    const randomUserAgent = FREE_USER_AGENTS[Math.floor(Math.random() * FREE_USER_AGENTS.length)];
    const controller = new AbortController();
    const timeoutMs = Math.max(2000, context.timeoutMs || 20000);
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(context.url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': context.userAgent || randomUserAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-IN,en-US;q=0.9,en;q=0.8',
          'Cache-Control': 'no-cache',
          'Upgrade-Insecure-Requests': '1',
        },
      });

      if (response.status === 403 || response.status === 429 || response.status === 503) {
        throw new Error(`SCRAPE_BLOCKED_HTTP_${response.status}`);
      }
      if (!response.ok) {
        throw new Error(`HTTP_ERROR_${response.status}`);
      }
      return await response.text();
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`SCRAPE_TIMEOUT_${timeoutMs}MS`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  protected extractMetaTags($: cheerio.CheerioAPI): Partial<ScrapedProductData> | null {
    try {
      const ogTitle = $('meta[property="og:title"]').attr('content') || $('title').text();
      const ogImage = $('meta[property="og:image"]').attr('content');
      const ogPrice =
        $('meta[property="product:price:amount"]').attr('content') ||
        $('meta[property="og:price:amount"]').attr('content') ||
        $('meta[itemprop="price"]').attr('content');

      const parsedPrice = this.cleanPrice(ogPrice);
      if (parsedPrice && parsedPrice > 0) {
        return {
          title: ogTitle,
          currentPrice: parsedPrice,
          currency: $('meta[property="product:price:currency"]').attr('content') || 'INR',
          availability: 'IN_STOCK',
          imageUrl: ogImage,
        };
      }
    } catch {
      // Ignore meta tag parse issues
    }
    return null;
  }

  protected extractJsonLd($: cheerio.CheerioAPI): Partial<ScrapedProductData> | null {
    let extracted: Partial<ScrapedProductData> | null = null;

    $('script[type="application/ld+json"]').each((_, el) => {
      if (extracted) return;
      try {
        const rawJson = $(el).html();
        if (!rawJson) return;
        const nodes = iterJsonLdNodes(JSON.parse(rawJson));
        for (const item of nodes) {
          const type = item['@type'];
          const isProduct = type === 'Product' || (Array.isArray(type) && type.includes('Product'));
          if (!isProduct) continue;

          const offers = item.offers as Record<string, unknown> | Record<string, unknown>[] | undefined;
          const offer = Array.isArray(offers) ? offers[0] : offers;
          if (!offer) continue;

          const price = this.cleanPrice(
            String(offer.price ?? offer.lowPrice ?? offer.highPrice ?? '')
          );
          if (!price || price <= 0) continue;

          const avail = String(offer.availability || '').toLowerCase();
          const availability = avail.includes('outofstock')
            ? 'OUT_OF_STOCK'
            : avail.includes('preorder')
            ? 'PRE_ORDER'
            : avail.includes('instock')
            ? 'IN_STOCK'
            : 'UNKNOWN';

          const image = item.image;
          extracted = {
            title: typeof item.name === 'string' ? item.name : undefined,
            currentPrice: price,
            originalPrice: this.cleanPrice(String(offer.highPrice ?? '')),
            currency: typeof offer.priceCurrency === 'string' ? offer.priceCurrency : 'INR',
            availability,
            imageUrl: Array.isArray(image) ? String(image[0]) : typeof image === 'string' ? image : undefined,
            canonicalUrl: typeof item.url === 'string' ? item.url : undefined,
          };
          break;
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    });

    return extracted;
  }

  protected abstract parseDom(
    $: cheerio.CheerioAPI,
    context: ScraperContext
  ): Promise<Partial<ScrapedProductData>>;

  protected cleanPrice(raw: string | undefined | null): number | undefined {
    if (!raw) return undefined;
    const match = raw.match(/([0-9][0-9,]*(?:\.[0-9]{1,2})?)/);
    if (!match) return undefined;
    const num = parseFloat(match[1].replace(/,/g, ''));
    return Number.isFinite(num) && num > 0 ? num : undefined;
  }

  private mergeScrapedData(
    domData: Partial<ScrapedProductData>,
    fallbackData: Partial<ScrapedProductData> | null
  ): ScrapedProductData {
    const title = domData.title || fallbackData?.title;
    const currentPrice = domData.currentPrice ?? fallbackData?.currentPrice;

    if (!title || currentPrice === undefined || Number.isNaN(currentPrice) || currentPrice <= 0) {
      throw new Error('SCRAPER_EXTRACTION_FAILED: Could not extract valid title or price');
    }

    const originalPrice = domData.originalPrice ?? fallbackData?.originalPrice;
    return {
      title: title.replace(/\s+/g, ' ').trim(),
      currentPrice,
      originalPrice: originalPrice && originalPrice > currentPrice ? originalPrice : undefined,
      currency: domData.currency || fallbackData?.currency || 'INR',
      availability:
        domData.availability && domData.availability !== 'UNKNOWN'
          ? domData.availability
          : fallbackData?.availability || 'IN_STOCK',
      imageUrl: domData.imageUrl || fallbackData?.imageUrl,
      externalId: domData.externalId,
      canonicalUrl: domData.canonicalUrl || fallbackData?.canonicalUrl,
    };
  }
}
