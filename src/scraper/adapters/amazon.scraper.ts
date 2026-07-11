// ============================================================================
// Amazon Scraper Adapter
// Handles amazon.in, amazon.com with fallback selector cascades & ASIN parsing
// ============================================================================

import * as cheerio from 'cheerio';
import { BaseScraper, ScrapedProductData, ScraperContext } from '../base.scraper';

export class AmazonScraper extends BaseScraper {
  readonly platformName = 'Amazon';
  readonly supportedDomains = ['amazon.in', 'amazon.com', 'amazon.co.uk'];

  protected async parseDom($: cheerio.CheerioAPI, context: ScraperContext): Promise<Partial<ScrapedProductData>> {
    // 1. Extract Title with fallback selectors
    const titleSelectors = [
      '#productTitle',
      '#title',
      'h1.a-size-large',
      '.qa-title-text'
    ];
    let title: string | undefined;
    for (const selector of titleSelectors) {
      const text = $(selector).text().trim();
      if (text) {
        title = text;
        break;
      }
    }

    // 2. Extract Price with multi-tier fallbacks (deal price, apex price, buybox price)
    const priceSelectors = [
      '.a-price.a-text-price.header-price.a-size-base.a-color-price .a-offscreen',
      '#corePriceDisplay_desktop_feature_div .a-price-whole',
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      '.a-price .a-offscreen',
      '#corePrice_feature_div .a-price-whole'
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

    // 2b. JSON-LD fallback for Amazon Price & Title accuracy
    if (!currentPrice || currentPrice === 0) {
      $('script[type="application/ld+json"]').each((_, elem) => {
        try {
          const jsonText = $(elem).html();
          if (jsonText) {
            const parsed = JSON.parse(jsonText);
            if (parsed && parsed.offers && parsed.offers.price) {
              const num = Number(parsed.offers.price);
              if (num > 0) currentPrice = num;
            }
          }
        } catch {
          // ignore invalid json-ld
        }
      });
    }

    // 3. Extract MRP / Original Price
    const originalPriceSelectors = [
      '#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen',
      '.a-price.a-text-price .a-offscreen',
      '#priceText'
    ];
    let originalPrice: number | undefined;
    for (const selector of originalPriceSelectors) {
      const text = $(selector).first().text().trim();
      const num = this.cleanPrice(text);
      if (num !== undefined && num > (currentPrice || 0)) {
        originalPrice = num;
        break;
      }
    }

    // 4. Availability Status
    const availabilityText = $('#availability').text().trim().toLowerCase();
    let availability: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER' | 'UNKNOWN' = 'IN_STOCK';
    if (availabilityText.includes('currently unavailable') || availabilityText.includes('out of stock')) {
      availability = 'OUT_OF_STOCK';
    } else if (availabilityText.includes('pre-order')) {
      availability = 'PRE_ORDER';
    }

    // 5. Product Image
    const imageUrl = $('#landingImage').attr('src') ||
                     $('#imgBlkFront').attr('src') ||
                     $('.a-dynamic-image').attr('src');

    const canonicalUrl =
      $('link[rel="canonical"]').attr('href') ||
      $('meta[property="og:url"]').attr('content');

    // 6. ASIN Extraction from URL
    const asinMatch = context.url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    const externalId = asinMatch ? asinMatch[1] : undefined;

    return {
      title,
      currentPrice,
      originalPrice,
      currency: context.url.includes('.in') ? 'INR' : 'USD',
      availability,
      imageUrl,
      canonicalUrl,
      externalId
    };
  }
}
