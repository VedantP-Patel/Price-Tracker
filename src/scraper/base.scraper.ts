// ============================================================================
// Scraper Abstraction Layer - Base Scraper Engine
// Handles HTTP fetching, Proxy rotation, User-Agent rotation, JSON-LD Schema
// extraction, and fallback selector cascades.
// ============================================================================

import * as cheerio from 'cheerio';

export interface ScrapedProductData {
  title: string;
  currentPrice: number;
  originalPrice?: number;
  currency: string;
  availability: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER' | 'UNKNOWN';
  imageUrl?: string;
  externalId?: string;
  canonicalUrl?: string;
  metadata?: Record<string, any>;
}

export interface ScraperContext {
  url: string;
  normalizedUrl: string;
  proxyUrl?: string;
  userAgent: string;
  timeoutMs: number;
}

// Free Open-Source User-Agent Pool (100% Free alternative to paid residential proxies)
const FREE_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.6422.113 Mobile Safari/537.36'
];

export abstract class BaseScraper {
  abstract readonly platformName: string;
  abstract readonly supportedDomains: string[];

  canHandle(url: string): boolean {
    try {
      const hostname = new URL(url).hostname.replace(/^www\./, '');
      return this.supportedDomains.some(domain => hostname.endsWith(domain));
    } catch {
      return false;
    }
  }

  async scrape(context: ScraperContext): Promise<ScrapedProductData> {
    const html = await this.fetchHtml(context);
    const $ = cheerio.load(html);

    // Step 1: Universal Free JSON-LD Schema.org extraction
    const jsonLdData = this.extractJsonLd($);

    // Step 2: Universal Free Open-Graph & Twitter Card Meta Tag extraction
    const metaTagData = this.extractMetaTags($);

    // Step 3: Attempt Platform-Specific DOM Parsing
    const domData = await this.parseDom($, context);

    // Step 4: Merge data with precedence: DOM specific > JSON-LD > Free Meta Tags
    return this.mergeScrapedData(domData, jsonLdData || metaTagData);
  }

  protected async fetchHtml(context: ScraperContext): Promise<string> {
    // Free User-Agent Rotation (pick random realistic browser header)
    const randomUserAgent = FREE_USER_AGENTS[Math.floor(Math.random() * FREE_USER_AGENTS.length)];

    const headers: Record<string, string> = {
      'User-Agent': context.userAgent || randomUserAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Upgrade-Insecure-Requests': '1',
    };

    const response = await fetch(context.url, {
      method: 'GET',
      headers,
    });

    if (response.status === 403 || response.status === 429 || response.status === 503) {
      throw new Error(`SCRAPE_BLOCKED_HTTP_${response.status}`);
    }

    if (!response.ok) {
      throw new Error(`HTTP_ERROR_${response.status}`);
    }

    return await response.text();
  }

  /**
   * Free Open-Graph & Twitter Card Meta Tag Extractor
   * Works on e-commerce sites without requiring complex JavaScript execution or paid proxies.
   */
  protected extractMetaTags($: cheerio.CheerioAPI): Partial<ScrapedProductData> | null {
    try {
      const ogTitle = $('meta[property="og:title"]').attr('content') || $('title').text();
      const ogImage = $('meta[property="og:image"]').attr('content');
      const ogPrice = $('meta[property="og:price:amount"]').attr('content')
        || $('meta[property="product:price:amount"]').attr('content')
        || $('meta[name="twitter:data1"]').attr('content');

      if (ogPrice) {
        const parsedPrice = parseFloat(ogPrice.replace(/[^0-9.]/g, ''));
        if (!isNaN(parsedPrice) && parsedPrice > 0) {
          return {
            title: ogTitle,
            currentPrice: parsedPrice,
            currency: 'INR',
            availability: 'IN_STOCK',
            imageUrl: ogImage,
          };
        }
      }
    } catch {
      // Ignore meta tag errors
    }
    return null;
  }

  /**
   * Extracts Schema.org JSON-LD Product structures embedded in page `<script type="application/ld+json">`.
   */
  protected extractJsonLd($: cheerio.CheerioAPI): Partial<ScrapedProductData> | null {
    let extracted: Partial<ScrapedProductData> | null = null;

    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const rawJson = $(el).html();
        if (!rawJson) return;
        const data = JSON.parse(rawJson);

        const items = Array.isArray(data) ? data : [data];
        for (const item of items) {
          const type = item['@type'];
          if (type === 'Product' || (Array.isArray(type) && type.includes('Product'))) {
            const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
            if (offer) {
              extracted = {
                title: item.name,
                currentPrice: parseFloat(offer.price || '0'),
                currency: offer.priceCurrency || 'INR',
                availability: (offer.availability || '').includes('InStock')
                  ? 'IN_STOCK'
                  : 'OUT_OF_STOCK',
                imageUrl: Array.isArray(item.image) ? item.image[0] : item.image,
                canonicalUrl: item.url,
              };
            }
          }
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    });

    return extracted;
  }

  /**
   * Platform-specific DOM parsing implemented by adapters.
   */
  protected abstract parseDom($: cheerio.CheerioAPI, context: ScraperContext): Promise<Partial<ScrapedProductData>>;

  /**
   * Cleans raw price strings (e.g. "₹44,999.00" -> 44999.00)
   */
  protected cleanPrice(raw: string | undefined | null): number | undefined {
    if (!raw) return undefined;
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const num = parseFloat(cleaned);
    return isNaN(num) ? undefined : num;
  }

  private mergeScrapedData(
    domData: Partial<ScrapedProductData>,
    jsonLdData: Partial<ScrapedProductData> | null
  ): ScrapedProductData {
    const title = domData.title || jsonLdData?.title;
    const currentPrice = domData.currentPrice ?? jsonLdData?.currentPrice;

    if (!title || currentPrice === undefined || isNaN(currentPrice)) {
      throw new Error('SCRAPER_EXTRACTION_FAILED: Could not extract valid title or price');
    }

    return {
      title: title.trim(),
      currentPrice,
      originalPrice: domData.originalPrice ?? jsonLdData?.originalPrice,
      currency: domData.currency || jsonLdData?.currency || 'INR',
      availability: domData.availability || jsonLdData?.availability || 'IN_STOCK',
      imageUrl: domData.imageUrl || jsonLdData?.imageUrl,
      externalId: domData.externalId,
      canonicalUrl: domData.canonicalUrl || jsonLdData?.canonicalUrl,
    };
  }
}
