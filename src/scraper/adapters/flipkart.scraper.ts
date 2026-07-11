// ============================================================================
// Flipkart Scraper Adapter
// Handles flipkart.com product pages with class obfuscation resilience
// ============================================================================

import * as cheerio from 'cheerio';
import { BaseScraper, ScrapedProductData, ScraperContext } from '../base.scraper';

export class FlipkartScraper extends BaseScraper {
  readonly platformName = 'Flipkart';
  readonly supportedDomains = ['flipkart.com'];

  protected async parseDom($: cheerio.CheerioAPI, context: ScraperContext): Promise<Partial<ScrapedProductData>> {
    // Flipkart uses obfuscated class names that change periodically.
    // We use a cascade of stable selectors + attribute patterns + JSON-LD fallback.

    // 1. Title
    const titleSelectors = [
      'span.B_NuCI', // Legacy class
      'h1._6EBuvT span',
      'h1 span',
      '.VU-ZEz'
    ];
    let title: string | undefined;
    for (const selector of titleSelectors) {
      const text = $(selector).text().trim();
      if (text) {
        title = text;
        break;
      }
    }

    // 2. Current Price
    const priceSelectors = [
      'div._30jeq3._16Jk6d',
      'div.Nx9bqj._4b5DiR',
      'div.Nx9bqj',
      '._30jeq3'
    ];
    let currentPrice: number | undefined;
    for (const selector of priceSelectors) {
      const priceText = $(selector).first().text().trim();
      const num = this.cleanPrice(priceText);
      if (num !== undefined && num > 0) {
        currentPrice = num;
        break;
      }
    }

    // 3. Original Strikethrough Price (MRP)
    const mrpSelectors = [
      'div._3I9_wc._2p6lqe',
      'div.yRaY8j.A6u-Iq',
      'div.yRaY8j'
    ];
    let originalPrice: number | undefined;
    for (const selector of mrpSelectors) {
      const text = $(selector).first().text().trim();
      const num = this.cleanPrice(text);
      if (num !== undefined && num > (currentPrice || 0)) {
        originalPrice = num;
        break;
      }
    }

    // 4. Availability check
    const outOfStockEl = $('._16FRp0, ._1vC4OE + div:contains("Sold Out"), button:contains("NOTIFY ME")');
    const availability = outOfStockEl.length > 0 ? 'OUT_OF_STOCK' : 'IN_STOCK';

    // 5. Image URL
    const imageUrl = $('img._396cs4, img._2r_T1I').attr('src');

    const canonicalUrl =
      $('link[rel="canonical"]').attr('href') ||
      $('meta[property="og:url"]').attr('content');

    // 6. Flipkart Serial Number (FSN) extraction from URL parameter `pid=`
    const urlObj = new URL(context.url);
    const externalId = urlObj.searchParams.get('pid') || undefined;

    return {
      title,
      currentPrice,
      originalPrice,
      currency: 'INR',
      availability,
      imageUrl,
      canonicalUrl,
      externalId
    };
  }
}
