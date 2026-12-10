import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        currentPrice: { gt: 0 },
        availabilityStatus: { not: 'OUT_OF_STOCK' },
      },
      include: {
        _count: {
          select: { trackedBy: true },
        },
      },
      orderBy: [{ lastSuccessAt: 'desc' }, { updatedAt: 'desc' }],
      take: 40,
    });

    const liveDeals = products
      .map((p) => {
        const currentPrice = Number(p.currentPrice);
        const peak = Math.max(
          Number(p.originalPrice || 0),
          Number(p.highestPrice || 0),
          currentPrice
        );
        const dropPercent = peak > currentPrice ? Math.round(((peak - currentPrice) / peak) * 100) : 0;

        return {
          id: p.id,
          title: p.title,
          domain: p.domain,
          url: p.url,
          imageUrl: p.imageUrl,
          currentPrice,
          originalPrice: peak,
          lowestPrice: Number(p.lowestPrice || currentPrice),
          dropPercent,
          aiAction: p.aiAction || 'WAIT',
          aiScore: p.aiScore || 50,
          aiReason: p.aiReason || 'Live tracked product from PricePulse index.',
          trackerCount: p._count.trackedBy,
          lastCheckedAt: p.lastCheckedAt?.toISOString() ?? null,
          availabilityStatus: p.availabilityStatus,
        };
      })
      .sort((a, b) => b.dropPercent - a.dropPercent || b.trackerCount - a.trackerCount);

    return NextResponse.json({ source: 'database', deals: liveDeals });
  } catch (err) {
    console.error('Failed loading live deals:', err);
    return NextResponse.json({ source: 'database', deals: [] });
  }
}
