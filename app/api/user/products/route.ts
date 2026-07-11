import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { detectPlatform, normalizeProductUrl } from '@/lib/platform';
import { prisma } from '@/lib/prisma';
import { getPriceCheckQueue, isQueueEnabled } from '@/lib/queue';
import { scrapeAndPersistProduct } from '@/lib/scrape-product';
import { createProductSchema } from '@/lib/validators';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const items = await prisma.trackedItem.findMany({
    where: { userId: user.id },
    include: {
      product: {
        include: {
          priceHistory: {
            orderBy: { scrapedAt: 'desc' },
            take: 1
          }
        }
      }
    },
    orderBy: { updatedAt: 'desc' }
  });

  // Stale-While-Revalidate: automatically trigger non-blocking background scrape
  // for any tracked product that hasn't been checked in the last 15 minutes
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);
  items.forEach((item) => {
    if (
      item.isActive &&
      (!item.product.lastCheckedAt || item.product.lastCheckedAt < fifteenMinsAgo)
    ) {
      scrapeAndPersistProduct(item.productId).catch((err) =>
        console.error(`SWR background refresh failed for ${item.productId}:`, err)
      );
    }
  });

  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createProductSchema.safeParse(body);

  if (!parsed.success) {
    const errorMsg = parsed.error.issues[0]?.message || 'Invalid product URL or alert parameters';
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }

  const { url, targetDropPercent, targetPrice } = parsed.data;
  const platform = detectPlatform(url);
  if (!platform) {
    return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
  }

  const normalizedUrl = normalizeProductUrl(url);
  const urlObj = new URL(normalizedUrl);

  const product = await prisma.product.upsert({
    where: { normalizedUrl },
    create: {
      url: normalizedUrl,
      normalizedUrl,
      domain: urlObj.hostname.replace(/^www\./, ''),
      title: 'Pending first scrape',
      currentPrice: 0,
      lowestPrice: 0,
      highestPrice: 0
    },
    update: {
      url: normalizedUrl
    }
  });

  const trackedItem = await prisma.trackedItem.upsert({
    where: {
      userId_productId: {
        userId: user.id,
        productId: product.id
      }
    },
    create: {
      userId: user.id,
      productId: product.id,
      targetPrice: targetPrice ?? null,
      thresholdPercentDrop: targetDropPercent ?? null
    },
    update: {
      targetPrice: targetPrice ?? null,
      thresholdPercentDrop: targetDropPercent ?? null,
      isActive: true
    }
  });

  if (isQueueEnabled()) {
    await getPriceCheckQueue().add(
      `scrape-${product.id}`,
      {
        productId: product.id,
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        domain: product.domain
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000
        }
      }
    );
  } else {
    await scrapeAndPersistProduct(product.id);
  }

  return NextResponse.json({ product, trackedItem }, { status: 201 });
}
