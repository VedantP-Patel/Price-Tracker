import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getPriceCheckQueue, isQueueEnabled } from '@/lib/queue';
import { scrapeAndPersistProduct } from '@/lib/scrape-product';

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const productId = body.productId as string | undefined;

  if (productId) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });

    if (isQueueEnabled()) {
      await getPriceCheckQueue().add(`scrape-${product.id}`, {
        productId: product.id,
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        domain: product.domain
      });
    } else {
      await scrapeAndPersistProduct(product.id);
    }

    return NextResponse.json({ queued: 1 });
  }

  const activeTrackings = await prisma.trackedItem.findMany({
    where: { isActive: true },
    include: { product: true }
  });

  const unique = new Map<string, typeof activeTrackings[number]['product']>();
  for (const row of activeTrackings) {
    unique.set(row.productId, row.product);
  }

  if (isQueueEnabled()) {
    for (const product of unique.values()) {
      await getPriceCheckQueue().add(`scrape-${product.id}`, {
        productId: product.id,
        url: product.url,
        normalizedUrl: product.normalizedUrl,
        domain: product.domain
      });
    }
  } else {
    for (const product of unique.values()) {
      await scrapeAndPersistProduct(product.id);
    }
  }

  return NextResponse.json({ queued: unique.size });
}
