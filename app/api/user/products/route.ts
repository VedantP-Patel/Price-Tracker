import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { detectPlatform, isPrivateOrLocalHost, normalizeProductUrl } from '@/lib/platform';
import { prisma } from '@/lib/prisma';
import { getPriceCheckQueue, isQueueEnabled } from '@/lib/queue';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { scrapeAndPersistProduct } from '@/lib/scrape-product';
import { createProductSchema } from '@/lib/validators';

export async function GET(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.trackedItem.findMany({
    where: { userId: user.id },
    include: {
      product: {
        include: {
          priceHistory: {
            orderBy: { scrapedAt: 'desc' },
            take: 10,
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  // Serialize Decimal fields cleanly & compute true previousPrice (distinct from currentPrice if available)
  const serialized = items.map((item) => {
    const currentPrice = Number(item.product.currentPrice || 0);
    const history = item.product.priceHistory.map((h) => ({
      id: h.id,
      price: Number(h.price),
      scrapedAt: h.scrapedAt.toISOString(),
    }));
    const previousEntry = history.find((h) => h.price !== currentPrice) ?? history[1] ?? null;

    return {
      id: item.id,
      targetPrice: item.targetPrice ? Number(item.targetPrice) : null,
      thresholdPercentDrop: item.thresholdPercentDrop ? Number(item.thresholdPercentDrop) : null,
      notifyOnAnyDrop: item.notifyOnAnyDrop,
      isActive: item.isActive,
      notifyEmail: item.notifyEmail,
      notifyPush: item.notifyPush,
      product: {
        id: item.product.id,
        url: item.product.url,
        title: item.product.title,
        domain: item.product.domain,
        currency: item.product.currency,
        availabilityStatus: item.product.availabilityStatus,
        currentPrice,
        originalPrice: item.product.originalPrice ? Number(item.product.originalPrice) : null,
        lowestPrice: Number(item.product.lowestPrice || currentPrice),
        highestPrice: Number(item.product.highestPrice || currentPrice),
        previousPrice: previousEntry ? previousEntry.price : null,
        aiScore: item.product.aiScore,
        aiAction: item.product.aiAction,
        aiReason: item.product.aiReason,
        imageUrl: item.product.imageUrl,
        lastCheckedAt: item.product.lastCheckedAt?.toISOString() ?? null,
        priceHistory: history,
      },
    };
  });

  return NextResponse.json(serialized);
}

export async function POST(request: Request) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ip = getClientIp(request);
  const limit = checkRateLimit(`add-product:${user.id}:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded for adding products. Please wait a moment.' },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);

  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || 'Invalid product URL or alert parameters';
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const { url, targetPrice, thresholdPercentDrop, targetDropPercent, notifyOnAnyDrop } = parsed.data;
  const effectiveDropPct = thresholdPercentDrop ?? targetDropPercent ?? null;

  const platform = detectPlatform(url);
  if (!platform) {
    return NextResponse.json(
      {
        error:
          'Unsupported store. Supported platforms: Amazon, Flipkart, Croma, Reliance Digital, Apple, Samsung, Nike, Sony.',
      },
      { status: 400 }
    );
  }

  const normalizedUrl = normalizeProductUrl(url);
  const urlObj = new URL(normalizedUrl);
  if (isPrivateOrLocalHost(urlObj.hostname)) {
    return NextResponse.json({ error: 'Invalid host' }, { status: 400 });
  }

  const product = await prisma.product.upsert({
    where: { normalizedUrl },
    create: {
      url: normalizedUrl,
      normalizedUrl,
      domain: urlObj.hostname.replace(/^www\./, ''),
      title: 'Pending initial price check',
      currentPrice: 0,
      lowestPrice: 0,
      highestPrice: 0,
    },
    update: {
      url: normalizedUrl,
    },
  });

  const trackedItem = await prisma.trackedItem.upsert({
    where: {
      userId_productId: {
        userId: user.id,
        productId: product.id,
      },
    },
    create: {
      userId: user.id,
      productId: product.id,
      targetPrice: targetPrice ?? null,
      thresholdPercentDrop: effectiveDropPct,
      notifyOnAnyDrop: notifyOnAnyDrop ?? false,
    },
    update: {
      targetPrice: targetPrice ?? null,
      thresholdPercentDrop: effectiveDropPct,
      ...(notifyOnAnyDrop !== undefined ? { notifyOnAnyDrop } : {}),
      isActive: true,
    },
  });

  let scrapeStatus: { queued?: boolean; success?: boolean; error?: string } = {};

  if (isQueueEnabled()) {
    await getPriceCheckQueue().add(
      `scrape-${product.id}`,
      {
        productId: product.id,
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        domain: product.domain,
      },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      }
    );
    scrapeStatus = { queued: true };
  } else {
    scrapeStatus = await scrapeAndPersistProduct(product.id);
  }

  const freshProduct = await prisma.product.findUnique({ where: { id: product.id } });

  return NextResponse.json(
    { product: freshProduct || product, trackedItem, scrapeStatus },
    { status: 201 }
  );
}
