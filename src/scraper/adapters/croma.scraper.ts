// ============================================================================
// Croma Scraper Adapter
// Dedicated parser for croma.com product pages with selector fallbacks.
// ============================================================================

import * as cheerio from 'cheerio';
import { BaseScraper, ScrapedProductData, ScraperContext } from '../base.scraper';

export class CromaScraper extends BaseScraper {
  readonly platformName = 'Croma';
  readonly supportedDomains = ['croma.com'];

  protected async parseDom($: cheerio.CheerioAPI, _context: ScraperContext): Promise<Partial<ScrapedProductData>> {
    const titleSelectors = [
      'h1.product-title',
      'h1.pdp-title',
      '[data-testid="product-title"]',
      'h1'
    ];

    let title: string | undefined;
    for (const selector of titleSelectors) {
      const text = $(selector).first().text().trim();
      if (text) {
        title = text;
        break;
      }
    }

    const priceSelectors = [
      '.amount',
      '.new-price',
      '.pdp-price .amount',
      '[data-testid="price"]'
    ];

    let currentPrice: number | undefined;
    for (const selector of priceSelectors) {
      const text = $(selector).first().text().trim();
      const value = this.cleanPrice(text);
      if (value !== undefined && value > 0) {
        currentPrice = value;
        break;
      }
    }

    const originalPriceSelectors = [
      '.old-price .amount',
      '.strike-price',
      '.mrp .amount'
    ];

    let originalPrice: number | undefined;
    for (const selector of originalPriceSelectors) {
      const text = $(selector).first().text().trim();
      const value = this.cleanPrice(text);
      if (value !== undefined && value > (currentPrice || 0)) {
        originalPrice = value;
        break;
      }
    }

    const availabilityText = [
      '.stock-status',
      '[data-testid="stock"]',
      '.availability'
    ]
      .map((selector) => $(selector).first().text().trim().toLowerCase())
      .find(Boolean) || '';

    let availability: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER' | 'UNKNOWN' = 'UNKNOWN';
    if (!availabilityText) {
      availability = 'UNKNOWN';
    } else if (
      availabilityText.includes('out of stock') ||
      availabilityText.includes('unavailable')
    ) {
      availability = 'OUT_OF_STOCK';
    } else if (availabilityText.includes('pre-order') || availabilityText.includes('preorder')) {
      availability = 'PRE_ORDER';
    } else {
      availability = 'IN_STOCK';
    }

    const imageUrl =
      $('meta[property="og:image"]').attr('content') ||
      $('img.product-image').first().attr('src') ||
      $('img').first().attr('src');

    const canonicalUrl =
      $('link[rel="canonical"]').attr('href') ||
      $('meta[property="og:url"]').attr('content');

    return {
      title,
      currentPrice,
      originalPrice,
      currency: 'INR',
      availability,
      imageUrl,
      canonicalUrl,
    };
  }
}
