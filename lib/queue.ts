import { Queue } from 'bullmq';

export type ScrapeJobPayload = {
  productId: string;
  url: string;
  normalizedUrl: string;
  domain: string;
};

let queueInstance: Queue<ScrapeJobPayload> | null = null;

export function isQueueEnabled(): boolean {
  return Boolean(process.env.REDIS_HOST && process.env.REDIS_PORT);
}

export function getPriceCheckQueue(): Queue<ScrapeJobPayload> {
  if (!isQueueEnabled()) {
    throw new Error('Redis queue is not configured. Set REDIS_HOST and REDIS_PORT.');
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
