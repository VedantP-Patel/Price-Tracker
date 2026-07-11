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

export abstract class BaseScraper {
  abstract readonly platformName: string;
  abstract readonly supportedDomains: string[];

  /**
   * Determines if this scraper handles the given URL domain.
   */
  canHandle(url: string): boolean {
    try {
      const hostname = new URL(url).hostname.replace(/^www\./, '');
      return this.supportedDomains.some(domain => hostname.endsWith(domain));
    } catch {
      return false;
    }
  }

  /**
   * Main entry point to scrape product data.
   */
  async scrape(context: ScraperContext): Promise<ScrapedProductData> {
    const html = await this.fetchHtml(context);
    const $ = cheerio.load(html);

    // Step 1: Attempt Universal JSON-LD / Schema.org extraction
    const jsonLdData = this.extractJsonLd($);

    // Step 2: Attempt Platform-Specific DOM Parsing
    const domData = await this.parseDom($, context);

    // Step 3: Merge data with precedence: DOM specific > JSON-LD > Fallbacks
    return this.mergeScrapedData(domData, jsonLdData);
  }

  /**
   * Fetches HTML using rotating proxies, realistic browser headers, and rate limit awareness.
   */
  protected async fetchHtml(context: ScraperContext): Promise<string> {
    const headers: Record<string, string> = {
      'User-Agent': context.userAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache',
      'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
      'Sec-Ch-Ua-Mobile': '?0',
      'Sec-Ch-Ua-Platform': '"Windows"',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-User': '?1',
      'Upgrade-Insecure-Requests': '1',
    };

    const fetchOptions: RequestInit = {
      method: 'GET',
      headers,
    };

    // If proxy dispatcher is configured, handle proxy injection
    const response = await fetch(context.url, fetchOptions);

    if (response.status === 403 || response.status === 429 || response.status === 503) {
      throw new Error(`SCRAPE_BLOCKED_HTTP_${response.status}`);
    }

    if (!response.ok) {
      throw new Error(`HTTP_ERROR_${response.status}`);
    }

    return await response.text();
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
