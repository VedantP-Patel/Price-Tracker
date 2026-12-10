import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { ProductClient } from './product-client';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ id: string }>;
};

export default async function ProductPage({ params }: Params) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  const { id } = await params;

  const detail = await prisma.trackedItem.findFirst({
    where: {
      id,
      userId: user.id,
    },
    include: {
      product: {
        include: {
          priceHistory: {
            orderBy: { scrapedAt: 'asc' },
            take: 180,
          },
        },
      },
    },
  });

  if (!detail) {
    redirect('/dashboard');
  }

  const serializedDetail = {
    id: detail.id,
    targetPrice: detail.targetPrice ? Number(detail.targetPrice) : null,
    thresholdPercentDrop: detail.thresholdPercentDrop ? Number(detail.thresholdPercentDrop) : null,
    notifyOnAnyDrop: detail.notifyOnAnyDrop,
    notifyEmail: detail.notifyEmail,
    notifyPush: detail.notifyPush,
    isActive: detail.isActive,
    product: {
      id: detail.product.id,
      title: detail.product.title,
      url: detail.product.url,
      domain: detail.product.domain,
      availabilityStatus: detail.product.availabilityStatus,
      imageUrl: detail.product.imageUrl,
      currentPrice: Number(detail.product.currentPrice),
      originalPrice: detail.product.originalPrice ? Number(detail.product.originalPrice) : null,
      lowestPrice: Number(detail.product.lowestPrice),
      highestPrice: Number(detail.product.highestPrice),
      lastCheckedAt: detail.product.lastCheckedAt?.toISOString() ?? null,
      priceHistory: detail.product.priceHistory.map((row) => ({
        id: row.id,
        price: Number(row.price),
        availability: row.availability,
        scrapedAt: row.scrapedAt.toISOString(),
      })),
    },
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <span>/</span>
          <span className="max-w-sm truncate text-slate-900 dark:text-slate-100">
            {detail.product.title}
          </span>
        </div>

        <ProductClient detail={serializedDetail} />
      </main>

      <Footer />
    </div>
  );
}
