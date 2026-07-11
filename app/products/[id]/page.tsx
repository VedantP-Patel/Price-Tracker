import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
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
      availabilityStatus: detail.product.availabilityStatus,
      priceHistory: detail.product.priceHistory.map((row) => ({
        ...row,
        price: Number(row.price),
        scrapedAt: row.scrapedAt.toISOString()
      }))
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2 text-xs font-bold text-slate-500">
          <Link href="/dashboard" className="hover:text-ink transition">
            ← Back to Dashboard
          </Link>
          <span>/</span>
          <span className="text-ink truncate max-w-xs">{detail.product.title}</span>
        </div>

        <ProductClient detail={serializedDetail} />
      </main>

      <Footer />
    </div>
  );
}
