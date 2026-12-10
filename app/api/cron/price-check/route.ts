import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { scrapeAndPersistProduct } from '@/lib/scrape-product';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, timeoutMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

async function scrapeWithGuards(productId: string, timeoutMs: number, retries: number) {
  let lastError = 'SCRAPE_FAILED';

  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const outcome = await withTimeout(
        scrapeAndPersistProduct(productId),
        timeoutMs,
        `SCRAPE_TIMEOUT_${timeoutMs}MS`
      );

      if (outcome.success) {
        return { success: true, attemptsUsed: attempt };
      }

      lastError = outcome.error || 'SCRAPE_FAILED';
    } catch (error: unknown) {
      lastError = error instanceof Error ? error.message : 'SCRAPE_FAILED';
    }
  }

  return { success: false, attemptsUsed: retries, error: lastError };
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const auth = request.headers.get('authorization');
  if (!auth) return false;

  return auth === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized cron request' }, { status: 401 });
  }

  const batchSize = Number(process.env.SCRAPE_BATCH_SIZE || 8);
  const hours = Number(process.env.SCRAPE_CHECK_INTERVAL_HOURS || 6);
  const timeoutMs = Number(process.env.SCRAPE_TIMEOUT_MS || 25000);
  const retries = Math.max(1, Number(process.env.SCRAPE_RETRIES || 2));
  const dueBefore = new Date(Date.now() - hours * 60 * 60 * 1000);
  const cronStartedAt = Date.now();

  const runLog = await prisma.cronRunLog.create({
    data: {
      trigger: 'vercel-cron',
      status: 'RUNNING',
    },
  });

  const dueTrackings = await prisma.trackedItem.findMany({
    where: {
      isActive: true,
      product: {
        OR: [
          { lastCheckedAt: null },
          { lastCheckedAt: { lt: dueBefore } },
        ],
      },
    },
    include: {
      product: true,
    },
    orderBy: {
      updatedAt: 'asc',
    },
    take: batchSize,
  });

  const uniqueProductIds = Array.from(new Set(dueTrackings.map((item) => item.productId)));

  const result = {
    processed: 0,
    success: 0,
    failed: 0,
    errors: [] as Array<{ productId: string; error: string; attemptsUsed: number }>,
  };

  const concurrency = Math.max(1, Math.min(5, Number(process.env.SCRAPE_CRON_CONCURRENCY || 3)));

  try {
    for (let i = 0; i < uniqueProductIds.length; i += concurrency) {
      const chunk = uniqueProductIds.slice(i, i + concurrency);
      const outcomes = await Promise.all(
        chunk.map(async (productId) => ({
          productId,
          outcome: await scrapeWithGuards(productId, timeoutMs, retries),
        }))
      );

      for (const { productId, outcome } of outcomes) {
        result.processed += 1;
        if (outcome.success) {
          result.success += 1;
        } else {
          result.failed += 1;
          result.errors.push({
            productId,
            error: outcome.error || 'SCRAPE_FAILED',
            attemptsUsed: outcome.attemptsUsed,
          });
        }
      }
    }

    await prisma.cronRunLog.update({
      where: { id: runLog.id },
      data: {
        processed: result.processed,
        success: result.success,
        failed: result.failed,
        status: result.failed > 0 ? 'PARTIAL_SUCCESS' : 'SUCCESS',
        durationMs: Date.now() - cronStartedAt,
        finishedAt: new Date(),
        errorSummary: result.errors.length > 0 ? JSON.stringify(result.errors.slice(0, 10)) : null,
      },
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'CRON_FAILED';
    await prisma.cronRunLog.update({
      where: { id: runLog.id },
      data: {
        processed: result.processed,
        success: result.success,
        failed: result.failed,
        status: 'FAILED',
        durationMs: Date.now() - cronStartedAt,
        finishedAt: new Date(),
        errorSummary: errMsg,
      },
    });

    return NextResponse.json({
      ...result,
      error: errMsg,
    }, { status: 500 });
  }

  return NextResponse.json(result);
}
