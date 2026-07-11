import { Queue } from 'bullmq';
import { scrapeAndPersistProduct } from './scrape-product';

export type ScrapeJobPayload = {
  productId: string;
  url: string;
  normalizedUrl: string;
  domain: string;
};

let queueInstance: Queue<ScrapeJobPayload> | null = null;

/**
 * Checks if optional Redis queue is enabled.
 * If false, PricePulse uses the 100% Free Database & Cron fallback automatically.
 */
export function isQueueEnabled(): boolean {
  return Boolean(process.env.REDIS_HOST && process.env.REDIS_PORT);
}

export function getPriceCheckQueue(): Queue<ScrapeJobPayload> {
  if (!isQueueEnabled()) {
    throw new Error('Redis queue is not configured. PricePulse will automatically use the Free Database Cron alternative.');
  }

  if (!queueInstance) {
    queueInstance = new Queue<ScrapeJobPayload>('price-check-queue', {
      connection: {
        host: process.env.REDIS_HOST as string,
        port: Number(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD || undefined,
        tls: process.env.REDIS_TLS === 'true' ? {} : undefined
      }
    });
  }

  return queueInstance;
}

/**
 * 100% Free Database / In-Memory Task Executor (Zero Redis Cost)
 * Executes product scraping asynchronously sequentially or in lightweight concurrency.
 */
export async function runFreeBatchScrape(productIds: string[]): Promise<number> {
  let successCount = 0;
  for (const id of productIds) {
    try {
      await scrapeAndPersistProduct(id);
      successCount++;
    } catch {
      // Continue next job
    }
  }
  return successCount;
}
