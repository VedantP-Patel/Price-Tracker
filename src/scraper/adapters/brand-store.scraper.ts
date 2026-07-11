// ============================================================================
// Brand Store Universal Scraper Adapter
// Handles official brand stores (Apple, Samsung, Nike) using structured
// Schema.org JSON-LD + OpenGraph meta tags + semantic price selectors
// ============================================================================

import * as cheerio from 'cheerio';
import { BaseScraper, ScrapedProductData, ScraperContext } from '../base.scraper';

export class BrandStoreScraper extends BaseScraper {
  readonly platformName = 'BrandStore';
  readonly supportedDomains = [
    'apple.com',
    'samsung.com',
    'nike.com'
  ];

  protected async parseDom($: cheerio.CheerioAPI, context: ScraperContext): Promise<Partial<ScrapedProductData>> {
    // 1. Title fallback from OpenGraph / meta tags / h1
    const title =
      $('meta[property="og:title"]').attr('content') ||
      $('h1').first().text().trim() ||
      $('title').text().trim();

    // 2. Price fallback from generic price attributes / meta tags
    const metaPrice =
      $('meta[property="product:price:amount"]').attr('content') ||
      $('meta[property="og:price:amount"]').attr('content');

    let currentPrice = this.cleanPrice(metaPrice);

    if (currentPrice === undefined) {
      // Look for common e-commerce price classes across Croma / Shopify / Brand stores
      const priceSelectors = [
        '.amount',
        '[data-testid="price"]',
        '.cp-price',
        '.price-current',
        '.product-price'
      ];
      for (const selector of priceSelectors) {
        const text = $(selector).first().text().trim();
        const num = this.cleanPrice(text);
        if (num !== undefined && num > 0) {
          currentPrice = num;
          break;
        }
      }
    }

    // 3. Currency
    const currency =
      $('meta[property="product:price:currency"]').attr('content') ||
      (context.url.includes('.in') ? 'INR' : 'USD');

    // 4. Image
    const imageUrl =
      $('meta[property="og:image"]').attr('content') ||
      $('link[rel="image_src"]').attr('href');

    const canonicalUrl =
      $('link[rel="canonical"]').attr('href') ||
      $('meta[property="og:url"]').attr('content');

    return {
      title,
      currentPrice,
      currency,
      availability: 'IN_STOCK',
      imageUrl,
      canonicalUrl
    };
  }
}
