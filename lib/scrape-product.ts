import { AvailabilityStatus } from '@prisma/client';
import { getAiPricePrediction } from '@/lib/ai-prediction';
import { normalizeProductUrl } from '@/lib/platform';
import { prisma } from '@/lib/prisma';
import { NotificationService } from '@/src/notifications/notification.service';
import { AmazonScraper } from '@/src/scraper/adapters/amazon.scraper';
import { BrandStoreScraper } from '@/src/scraper/adapters/brand-store.scraper';
import { CromaScraper } from '@/src/scraper/adapters/croma.scraper';
import { FlipkartScraper } from '@/src/scraper/adapters/flipkart.scraper';
import { RelianceDigitalScraper } from '@/src/scraper/adapters/reliance-digital.scraper';
import { BaseScraper, ScrapedProductData } from '@/src/scraper/base.scraper';

const notificationService = new NotificationService();

const scrapers: BaseScraper[] = [
  new AmazonScraper(),
  new FlipkartScraper(),
  new CromaScraper(),
  new RelianceDigitalScraper(),
  new BrandStoreScraper(),
];

const HISTORY_HEARTBEAT_MS = 24 * 60 * 60 * 1000;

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

async function scrapeViaPythonService(
  url: string,
  timeoutMs: number
): Promise<(ScrapedProductData & { extractionMethod?: string }) | null> {
  const baseUrl = process.env.SCRAPER_SERVICE_URL?.trim();
  if (!baseUrl) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.SCRAPER_SERVICE_SECRET) {
      headers['X-Scraper-Secret'] = process.env.SCRAPER_SERVICE_SECRET;
    }

    const res = await fetch(`${baseUrl.replace(/\/$/, '')}/scrape`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ url, timeout_ms: timeoutMs }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `PY_SCRAPER_HTTP_${res.status}`);
    }

    const data = await res.json();
    return {
      title: data.title,
      currentPrice: Number(data.current_price),
      originalPrice: data.original_price ? Number(data.original_price) : undefined,
      currency: data.currency || 'INR',
      availability: data.availability || 'UNKNOWN',
      imageUrl: data.image_url || undefined,
      externalId: data.external_id || undefined,
      canonicalUrl: data.canonical_url || undefined,
      extractionMethod: data.extraction_method || 'python-curl_cffi',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Live URL preview/verification without persisting a Product row (used by /api/deals/verify).
 */
export async function scrapeUrlPreview(
  url: string,
  timeoutMs = 15000
): Promise<ScrapedProductData & { engine: 'python' | 'typescript' }> {
  const normalizedUrl = normalizeProductUrl(url);
  try {
    const pyResult = await scrapeViaPythonService(normalizedUrl, timeoutMs);
    if (pyResult) {
      return { ...pyResult, engine: 'python' };
    }
  } catch {
    // Fallback to TypeScript scraper if Python worker is unreachable
  }

  const scraper = scrapers.find((candidate) => candidate.canHandle(normalizedUrl));
  if (!scraper) {
    throw new Error('NO_SCRAPER_FOUND');
  }
  const tsResult = await scraper.scrape({
    url: normalizedUrl,
    normalizedUrl,
    userAgent: '',
    timeoutMs,
  });
  return { ...tsResult, engine: 'typescript' };
}

export async function scrapeAndPersistProduct(
  productId: string
): Promise<{ success: boolean; error?: string; engine?: string }> {
  const startTime = Date.now();
  const timeoutMs = Number(process.env.SCRAPE_TIMEOUT_MS || 25000);

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) {
    return { success: false, error: 'PRODUCT_NOT_FOUND' };
  }

  let engineUsed = 'typescript';
  let result: ScrapedProductData | null = null;

  try {
    // Prefer Python curl_cffi TLS-impersonating engine when available
    try {
      const pyRes = await scrapeViaPythonService(product.url, timeoutMs);
      if (pyRes) {
        result = pyRes;
        engineUsed = `python:${pyRes.extractionMethod || 'curl_cffi'}`;
      }
    } catch (pyErr: unknown) {
      // Only fall back to TypeScript fetch if Python service is down/unconfigured;
      // if target blocked us (403/429/CAPTCHA), propagate or try TS once.
      const msg = pyErr instanceof Error ? pyErr.message : '';
      if (msg.includes('SCRAPE_CAPTCHA') || msg.includes('SCRAPE_BLOCKED')) {
        throw pyErr;
      }
    }

    if (!result) {
      const scraper = scrapers.find((candidate) => candidate.canHandle(product.url));
      if (!scraper) {
        return { success: false, error: 'NO_SCRAPER_FOUND' };
      }
      result = await scraper.scrape({
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        userAgent: '',
        timeoutMs,
      });
      engineUsed = `ts:${scraper.platformName}`;
    }

    const durationMs = Date.now() - startTime;
    const availability = castAvailability(result.availability);
    const canonicalUrl = result.canonicalUrl
      ? normalizeProductUrl(result.canonicalUrl)
      : product.normalizedUrl;

    let previousLivePrice: number | null = null;

    await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id: productId } });
      if (!existing) throw new Error('PRODUCT_NOT_FOUND');

      previousLivePrice = Number(existing.currentPrice) > 0 ? Number(existing.currentPrice) : null;
      const newPrice = result!.currentPrice;
      const existingLowest = Number(existing.lowestPrice);
      const existingHighest = Number(existing.highestPrice);

      const lowestPrice = existingLowest > 0 ? Math.min(existingLowest, newPrice) : newPrice;
      const highestPrice = existingHighest > 0 ? Math.max(existingHighest, newPrice) : newPrice;

      // Deduplicate PriceHistory on free-tier Postgres: only write if price/availability changed or >24h heartbeat
      const latestHistory = await tx.priceHistory.findFirst({
        where: { productId },
        orderBy: { scrapedAt: 'desc' },
      });

      const priceChanged = !latestHistory || Number(latestHistory.price) !== newPrice;
      const availabilityChanged = !latestHistory || latestHistory.availability !== availability;
      const heartbeatDue =
        !latestHistory || Date.now() - latestHistory.scrapedAt.getTime() >= HISTORY_HEARTBEAT_MS;

      if (priceChanged || availabilityChanged || heartbeatDue) {
        await tx.priceHistory.create({
          data: {
            productId,
            price: newPrice,
            originalPrice: result!.originalPrice,
            currency: result!.currency,
            availability,
          },
        });
      }

      const recentPricesRows = await tx.priceHistory.findMany({
        where: { productId },
        orderBy: { scrapedAt: 'asc' },
        take: 60,
        select: { price: true },
      });
      const historySeries = recentPricesRows.map((r) => Number(r.price));
      const analytics = getAiPricePrediction(
        newPrice,
        lowestPrice,
        highestPrice,
        result!.originalPrice ?? (existing.originalPrice ? Number(existing.originalPrice) : null),
        historySeries
      );

      // Guard against overwriting canonicalUrl with another existing product URL
      const conflictingProduct =
        canonicalUrl !== existing.normalizedUrl
          ? await tx.product.findUnique({ where: { normalizedUrl: canonicalUrl }, select: { id: true } })
          : null;
      const safeCanonical = conflictingProduct ? existing.normalizedUrl : canonicalUrl;

      await tx.product.update({
        where: { id: productId },
        data: {
          url: safeCanonical,
          normalizedUrl: safeCanonical,
          domain: new URL(safeCanonical).hostname.replace(/^www\./, ''),
          title: result!.title || existing.title,
          imageUrl: result!.imageUrl || existing.imageUrl,
          currentPrice: newPrice,
          originalPrice: result!.originalPrice ?? existing.originalPrice,
          availabilityStatus: availability,
          lowestPrice,
          highestPrice,
          aiScore: analytics.confidenceScore,
          aiAction: analytics.action,
          aiReason: analytics.reasoning,
          volatilityPct: analytics.volatilityPct,
          externalId: result!.externalId ?? existing.externalId,
          lastCheckedAt: new Date(),
          lastSuccessAt: new Date(),
          lastPriceChangeAt: priceChanged ? new Date() : existing.lastPriceChangeAt,
          consecutiveErrors: 0,
        },
      });

      await tx.scrapeJobLog.create({
        data: {
          productId,
          status: 'SUCCESS',
          httpStatusCode: 200,
          durationMs,
          parserVersion: engineUsed,
        },
      });
    });

    await notificationService.evaluateAndNotify(productId, result.currentPrice, previousLivePrice);
    return { success: true, engine: engineUsed };
  } catch (error: unknown) {
    const durationMs = Date.now() - startTime;
    const message = error instanceof Error ? error.message : 'Unknown scrape error';

    const status = message.includes('CAPTCHA')
      ? 'CAPTCHA'
      : message.includes('BLOCKED')
      ? 'BLOCKED'
      : message.includes('404')
      ? 'PAGE_NOT_FOUND'
      : 'FAILED';

    await prisma.scrapeJobLog.create({
      data: {
        productId,
        status,
        errorMessage: message,
        durationMs,
        parserVersion: engineUsed,
      },
    });

    await prisma.product.update({
      where: { id: productId },
      data: {
        lastCheckedAt: new Date(),
        consecutiveErrors: { increment: 1 },
      },
    });

    return { success: false, error: message };
  }
}
