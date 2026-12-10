import { Queue, Worker, Job } from 'bullmq';
import { prisma } from '../../lib/prisma';
import { scrapeAndPersistProduct } from '../../lib/scrape-product';

export interface ScrapeJobPayload {
  productId: string;
  url: string;
  normalizedUrl: string;
  domain: string;
}

const redisConnection = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
};

export const priceCheckQueue = new Queue<ScrapeJobPayload>('price-check-queue', {
  connection: redisConnection,
});

export async function setupPeriodicScheduler() {
  await priceCheckQueue.add(
    'schedule-all-products',
    { productId: 'cron-master', url: '', normalizedUrl: '', domain: '' },
    {
      repeat: {
        pattern: '*/15 * * * *',
      },
    }
  );
  console.log('Periodic price check cron scheduled: */15 * * * *');
}

export const priceCheckWorker = new Worker<ScrapeJobPayload>(
  'price-check-queue',
  async (job: Job<ScrapeJobPayload>) => {
    if (job.name === 'schedule-all-products') {
      await enqueueActiveProducts();
      return { status: 'CRON_ENQUEUED' };
    }

    const { productId } = job.data;
    const outcome = await scrapeAndPersistProduct(productId);
    if (!outcome.success) {
      throw new Error(outcome.error || 'SCRAPE_FAILED');
    }
    return { status: 'SUCCESS', engine: outcome.engine };
  },
  {
    connection: redisConnection,
    concurrency: Number(process.env.SCRAPER_MAX_CONCURRENCY || 5),
    limiter: {
      max: Number(process.env.SCRAPER_RATE_LIMIT_PER_SECOND || 8),
      duration: 1000,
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
