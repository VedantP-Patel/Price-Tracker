// ============================================================================
// BullMQ Scheduling & Worker Queue Engine
// Schedules periodic price scraping jobs (every 6 hours) & executes rate-limited
// jobs across platform scrapers.
// ============================================================================

import { Queue, Worker, Job } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { AmazonScraper } from '../scraper/adapters/amazon.scraper';
import { FlipkartScraper } from '../scraper/adapters/flipkart.scraper';
import { CromaScraper } from '../scraper/adapters/croma.scraper';
import { BrandStoreScraper } from '../scraper/adapters/brand-store.scraper';
import { BaseScraper } from '../scraper/base.scraper';
import { NotificationService } from '../notifications/notification.service';

const prisma = new PrismaClient();
const notificationService = new NotificationService();

// Register Scraper Adapters in Registry
const scrapers: BaseScraper[] = [
  new AmazonScraper(),
  new FlipkartScraper(),
  new CromaScraper(),
  new BrandStoreScraper()
];

export interface ScrapeJobPayload {
  productId: string;
  url: string;
  normalizedUrl: string;
  domain: string;
}

/**
 * Price Check Queue setup with Upstash / Redis Connection
 */
export const priceCheckQueue = new Queue<ScrapeJobPayload>('price-check-queue', {
  connection: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
  },
});

/**
 * Initializes cron scheduler to enqueue all active products every 6 hours.
 */
export async function setupPeriodicScheduler() {
  await priceCheckQueue.add(
    'schedule-all-products',
    { productId: 'cron-master', url: '', normalizedUrl: '', domain: '' },
    {
      repeat: {
        pattern: '0 */6 * * *', // Every 6 hours at minute 0
      },
    }
  );
  console.log('Periodic price check cron scheduled: 0 */6 * * *');
}

/**
 * BullMQ Worker processing each product scrape job with per-domain concurrency limits.
 */
export const priceCheckWorker = new Worker<ScrapeJobPayload>(
  'price-check-queue',
  async (job: Job<ScrapeJobPayload>) => {
    const startTime = Date.now();

    // Handle master cron dispatch job
    if (job.name === 'schedule-all-products') {
      await enqueueActiveProducts();
      return { status: 'CRON_ENQUEUED' };
    }

    const { productId, url, normalizedUrl, domain } = job.data;
    const scraper = scrapers.find(s => s.canHandle(url));

    if (!scraper) {
      throw new Error(`NO_SCRAPER_FOUND_FOR_DOMAIN_${domain}`);
    }

    try {
      const result = await scraper.scrape({
        url,
        normalizedUrl,
        userAgent: getRandomUserAgent(),
        timeoutMs: 30000,
      });

      const durationMs = Date.now() - startTime;

      // 1. Transactionally update Product live state & append PriceHistory
      const updatedProduct = await prisma.$transaction(async (tx) => {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) throw new Error('PRODUCT_NOT_FOUND');

        const newPrice = result.currentPrice;
        const lowest = Number(product.lowestPrice) > 0 && Number(product.lowestPrice) < newPrice
          ? product.lowestPrice
          : newPrice;
        const highest = Number(product.highestPrice) > newPrice
          ? product.highestPrice
          : newPrice;

        const updated = await tx.product.update({
          where: { id: productId },
          data: {
            title: result.title || product.title,
            imageUrl: result.imageUrl || product.imageUrl,
            currentPrice: newPrice,
            originalPrice: result.originalPrice || product.originalPrice,
            availabilityStatus: result.availability,
            lowestPrice: lowest,
            highestPrice: highest,
            lastCheckedAt: new Date(),
            lastSuccessAt: new Date(),
            consecutiveErrors: 0,
          },
        });

        // Insert historic record
        await tx.priceHistory.create({
          data: {
            productId,
            price: newPrice,
            originalPrice: result.originalPrice,
            currency: result.currency,
            availability: result.availability,
          },
        });

        // Log successful job
        await tx.scrapeJobLog.create({
          data: {
            productId,
            status: 'SUCCESS',
            httpStatusCode: 200,
            durationMs,
          },
        });

        return updated;
      });

      // 2. Check and send price drop notifications
      await notificationService.evaluateAndNotify(productId, Number(updatedProduct.currentPrice));

      return { status: 'SUCCESS', price: result.currentPrice };
    } catch (error: any) {
      const durationMs = Date.now() - startTime;
      await prisma.scrapeJobLog.create({
        data: {
          productId,
          status: 'FAILED',
          errorMessage: error.message || 'Unknown scrape error',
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

      throw error;
    }
  },
  {
    connection: priceCheckQueue.opts.connection,
    concurrency: 5, // Worker-level concurrency
    limiter: {
      max: 10,
      duration: 1000, // Max 10 scrapes per second across all domains
    },
  }
);

async function enqueueActiveProducts() {
  const activeTrackings = await prisma.trackedItem.findMany({
    where: { isActive: true },
    select: { product: true },
    distinct: ['productId'],
  });

  for (const { product } of activeTrackings) {
    await priceCheckQueue.add(
      `scrape-${product.id}`,
      {
        productId: product.id,
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        domain: product.domain,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      }
    );
  }
}

function getRandomUserAgent(): string {
  const agents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  ];
  return agents[Math.floor(Math.random() * agents.length)];
}
