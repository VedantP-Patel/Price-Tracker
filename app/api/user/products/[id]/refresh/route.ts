import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { scrapeAndPersistProduct } from '@/lib/scrape-product';

type Params = {
  params: Promise<{ id: string }>;
};

const REFRESH_COOLDOWN_MS = 5 * 60 * 1000;

export async function POST(request: Request, { params }: Params) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = await params;

  const tracked = await prisma.trackedItem.findFirst({
    where: { id, userId: user.id },
    include: { product: true },
  });

  if (!tracked) {
    return NextResponse.json({ error: 'Tracked product not found' }, { status: 404 });
  }

  if (
    tracked.product.lastCheckedAt &&
    Date.now() - tracked.product.lastCheckedAt.getTime() < REFRESH_COOLDOWN_MS
  ) {
    const remainingSec = Math.ceil(
      (REFRESH_COOLDOWN_MS - (Date.now() - tracked.product.lastCheckedAt.getTime())) / 1000
    );
    return NextResponse.json(
      { error: `Recently checked. Please wait ${remainingSec}s before refreshing again.` },
      { status: 429 }
    );
  }

  const outcome = await scrapeAndPersistProduct(tracked.productId);
  if (!outcome.success) {
    return NextResponse.json(
      { ok: false, error: outcome.error || 'Scrape failed' },
      { status: 502 }
    );
  }

  const updated = await prisma.product.findUnique({ where: { id: tracked.productId } });
  return NextResponse.json({
    ok: true,
    engine: outcome.engine,
    currentPrice: updated ? Number(updated.currentPrice) : null,
    lastCheckedAt: updated?.lastCheckedAt?.toISOString() ?? null,
  });
}
