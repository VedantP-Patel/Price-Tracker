import Link from 'next/link';
import { ExternalLink, Lock, Package } from 'lucide-react';
import { getSessionUser } from '@/lib/auth';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PublicWishlistPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const [{ userId }, viewer] = await Promise.all([params, getSessionUser()]);

  const owner = await prisma.user
    .findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        isWishlistPublic: true,
        trackedItems: {
          where: { isActive: true },
          include: { product: true },
          orderBy: { updatedAt: 'desc' },
        },
      },
    })
    .catch(() => null);

  const isOwner = viewer?.id === owner?.id;
  const visible = Boolean(owner && (owner.isWishlistPublic || isOwner));

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={viewer} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        {!owner ? (
          <div className="surface-card p-12 text-center">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Wishlist not found
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Check the URL or create your own tracked watchlist.
            </p>
            <Link href="/signup" className="btn-primary mt-6 inline-flex text-xs">
              Start Tracking Free
            </Link>
          </div>
        ) : !visible ? (
          <div className="surface-card p-12 text-center">
            <Lock className="mx-auto h-8 w-8 text-slate-400" />
            <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
              This wishlist is private
            </h1>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              The owner has not enabled public sharing in their settings.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="surface-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                  {owner.name || 'PricePulse Member'}&apos;s Wishlist
                </h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {owner.trackedItems.length} active tracked items
                </p>
              </div>
              <Link href="/signup" className="btn-primary text-xs">
                Create Your Own Watchlist
              </Link>
            </div>

            {owner.trackedItems.length === 0 ? (
              <div className="surface-card p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No active items in this wishlist yet.
              </div>
            ) : (
              <div className="grid gap-4">
                {owner.trackedItems.map((item) => {
                  const cur = Number(item.product.currentPrice);
                  const storeUrl = `/api/go?url=${encodeURIComponent(item.product.url)}&store=${encodeURIComponent(item.product.domain)}`;

                  return (
                    <div
                      key={item.id}
                      className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700">
                          {item.product.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.title}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <Package className="h-5 w-5 text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {item.product.domain}
                          </span>
                          <h2 className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                            {item.product.title}
                          </h2>
                          <p className="tabular-nums mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100">
                            {cur > 0 ? `₹${cur.toLocaleString('en-IN')}` : 'Pending'}
                          </p>
                        </div>
                      </div>

                      <a
                        href={storeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary shrink-0 text-xs"
                      >
                        View at Store
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
