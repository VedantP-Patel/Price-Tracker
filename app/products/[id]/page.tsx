import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ProductClient } from './product-client';

type Params = {
  params: { id: string };
};

export default async function ProductPage({ params }: Params) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  const detail = await prisma.trackedItem.findFirst({
    where: {
      id: params.id,
      userId: user.id
    },
    include: {
      product: {
        include: {
          priceHistory: {
            orderBy: { scrapedAt: 'asc' },
            take: 180
          }
        }
      }
    }
  });

  if (!detail) {
    redirect('/dashboard');
  }

  const serializedDetail = {
    ...detail,
    targetPrice: detail.targetPrice ? Number(detail.targetPrice) : null,
    thresholdPercentDrop: detail.thresholdPercentDrop ? Number(detail.thresholdPercentDrop) : null,
    product: {
      ...detail.product,
      currentPrice: Number(detail.product.currentPrice),
      priceHistory: detail.product.priceHistory.map((row) => ({
        ...row,
        price: Number(row.price),
        scrapedAt: row.scrapedAt.toISOString(),
      })),
    },
  };

  return (
    <main className="mx-auto max-w-5xl p-6 pb-16">
      <ProductClient detail={serializedDetail} />
    </main>
  );
}
