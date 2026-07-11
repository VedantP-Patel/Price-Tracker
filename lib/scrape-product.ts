import { AvailabilityStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { normalizeProductUrl } from '@/lib/platform';
import { NotificationService } from '@/src/notifications/notification.service';
import { AmazonScraper } from '@/src/scraper/adapters/amazon.scraper';
import { BrandStoreScraper } from '@/src/scraper/adapters/brand-store.scraper';
import { CromaScraper } from '@/src/scraper/adapters/croma.scraper';
import { FlipkartScraper } from '@/src/scraper/adapters/flipkart.scraper';
import { BaseScraper } from '@/src/scraper/base.scraper';

const notificationService = new NotificationService();

const scrapers: BaseScraper[] = [
  new AmazonScraper(),
  new FlipkartScraper(),
  new CromaScraper(),
  new BrandStoreScraper(),
];

function getRandomUserAgent(): string {
  const agents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  ];
  return agents[Math.floor(Math.random() * agents.length)];
}

function castAvailability(value: string): AvailabilityStatus {
  switch (value) {
    case 'IN_STOCK':
      return AvailabilityStatus.IN_STOCK;
    case 'OUT_OF_STOCK':
      return AvailabilityStatus.OUT_OF_STOCK;
    case 'PRE_ORDER':
      return AvailabilityStatus.PRE_ORDER;
    default:
      return AvailabilityStatus.UNKNOWN;
  }
}

export async function scrapeAndPersistProduct(productId: string): Promise<{ success: boolean; error?: string }> {
  const startTime = Date.now();

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    return { success: false, error: 'PRODUCT_NOT_FOUND' };
  }

  const scraper = scrapers.find((candidate) => candidate.canHandle(product.url));
  if (!scraper) {
    return { success: false, error: 'NO_SCRAPER_FOUND' };
  }

  try {
    const result = await scraper.scrape({
      url: product.url,
      normalizedUrl: product.normalizedUrl,
      userAgent: getRandomUserAgent(),
      timeoutMs: 30000,
    });

    const durationMs = Date.now() - startTime;
    const availability = castAvailability(result.availability);
    const canonicalUrl = result.canonicalUrl ? normalizeProductUrl(result.canonicalUrl) : product.normalizedUrl;

    await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id: productId } });
      if (!existing) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      const newPrice = result.currentPrice;
      const existingLowest = Number(existing.lowestPrice);
      const existingHighest = Number(existing.highestPrice);

      const lowestPrice = existingLowest > 0 ? Math.min(existingLowest, newPrice) : newPrice;
      const highestPrice = existingHighest > 0 ? Math.max(existingHighest, newPrice) : newPrice;

      await tx.product.update({
        where: { id: productId },
        data: {
          url: canonicalUrl,
          normalizedUrl: canonicalUrl,
          domain: new URL(canonicalUrl).hostname.replace(/^www\./, ''),
          title: result.title || existing.title,
          imageUrl: result.imageUrl || existing.imageUrl,
          currentPrice: newPrice,
          originalPrice: result.originalPrice ?? existing.originalPrice,
          availabilityStatus: availability,
          lowestPrice,
          highestPrice,
          externalId: result.externalId ?? existing.externalId,
          lastCheckedAt: new Date(),
          lastSuccessAt: new Date(),
          consecutiveErrors: 0,
        },
      });

      await tx.priceHistory.create({
        data: {
          productId,
          price: newPrice,
          originalPrice: result.originalPrice,
          currency: result.currency,
          availability,
        },
      });

      await tx.scrapeJobLog.create({
        data: {
          productId,
          status: 'SUCCESS',
          httpStatusCode: 200,
          durationMs,
        },
      });
    });

    await notificationService.evaluateAndNotify(productId, result.currentPrice);
    return { success: true };
  } catch (error: any) {
    const durationMs = Date.now() - startTime;

    await prisma.scrapeJobLog.create({
      data: {
        productId,
        status: 'FAILED',
        errorMessage: error?.message || 'Unknown scrape error',
        durationMs,
      },
    });

    await prisma.product.update({
      where: { id: productId },
      data: {
        lastCheckedAt: new Date(),
        consecutiveErrors: { increment: 1 },
      },
    });

    return { success: false, error: error?.message || 'SCRAPE_FAILED' };
  }
}
