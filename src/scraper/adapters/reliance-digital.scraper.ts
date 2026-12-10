import * as cheerio from 'cheerio';
import { BaseScraper, ScrapedProductData } from '../base.scraper';

export class RelianceDigitalScraper extends BaseScraper {
  readonly platformName = 'RelianceDigital';
  readonly supportedDomains = ['reliancedigital.in'];

  protected async parseDom(
    $: cheerio.CheerioAPI
  ): Promise<Partial<ScrapedProductData>> {
    const title =
      $('h1.pdp__title').first().text().trim() ||
      $('h1[itemprop="name"]').first().text().trim() ||
      $('h1').first().text().trim();

    const currentPrice =
      this.cleanPrice($('.pdp__offerPrice').first().text()) ||
      this.cleanPrice($('[data-testid="pdp-price"]').first().text());

    const originalPrice =
      this.cleanPrice($('.pdp__mrpPrice').first().text()) ||
      this.cleanPrice($('.pdp__strikePrice').first().text());

    const imageUrl =
      $('meta[property="og:image"]').attr('content') ||
      $('img.pdp__image').first().attr('src');

    return {
      title: title || undefined,
      currentPrice,
      originalPrice,
      currency: 'INR',
      availability: currentPrice ? 'IN_STOCK' : 'UNKNOWN',
      imageUrl,
    };
  }
}
