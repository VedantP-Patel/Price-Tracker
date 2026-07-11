import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function PublicWishlistPage({
  params
}: {
  params: { userId: string };
}) {
  let user = null;
  try {
    user = await prisma.user.findUnique({
      where: { id: params.userId },
      include: {
        trackedItems: {
          where: { isActive: true },
          include: {
            product: true
          }
        }
      }
    });
  } catch {
    user = null;
  }

  // Fallback demo wishlist if user id is demo or user not found
  const isDemo = !user || params.userId === 'demo';
  const displayName = user?.name || (isDemo ? 'Vedant Patel' : 'PricePulse User');
  const items = user?.trackedItems || [];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black shadow-sm">
              PP
            </div>
            <span className="text-xl font-black tracking-tight text-ink">PricePulse Wishlist</span>
          </Link>
          <Link href="/signup" className="btn-primary px-4 py-2 text-xs font-bold">
            Create Your Free Wishlist →
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-10 sm:px-6">
        {/* Wishlist Header Card */}
        <div className="card p-8 bg-white border border-slate-200/80 shadow-xl mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-coral to-amber-500 text-white text-2xl font-black shadow-md">
                🎁
              </div>
              <div>
                <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600 mb-1.5">
                  Public Gift &amp; Wishlist Profile
                </span>
                <h1 className="text-2xl sm:text-3xl font-black text-ink">
                  {displayName}&apos;s Tracked Wishlist
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Updated automatically every 15 minutes by PricePulse automated price protection engine.
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
                ✓ {items.length} Active Items
              </span>
            </div>
          </div>
        </div>

        {/* Wishlist Items List */}
        {items.length === 0 ? (
          <div className="card p-12 text-center border border-slate-200/80 bg-white">
            <p className="text-4xl mb-3">🛍️</p>
            <h3 className="text-lg font-black text-ink">This wishlist is currently empty</h3>
            <p className="text-xs text-slate-500 mt-1">
              Add products on Amazon India, Flipkart, or Croma to start tracking price drops!
            </p>
            <Link href="/" className="btn-primary inline-block mt-6 px-6 py-2.5 text-xs">
              Explore PricePulse Home
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {items.map((item) => {
              const cur = Number(item.product.currentPrice);
              const searchUrl = `/api/go?q=${encodeURIComponent(item.product.title)}&store=${encodeURIComponent(item.product.domain)}`;
              const storeUrl =
                item.product.availabilityStatus === 'OUT_OF_STOCK' || item.product.availabilityStatus === 'UNKNOWN'
                  ? searchUrl
                  : `/api/go?url=${encodeURIComponent(item.product.url)}&store=${item.product.domain}`;

              return (
                <div
                  key={item.id}
                  className="card p-5 border border-slate-200/80 bg-white shadow-sm hover:shadow-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 bg-slate-50 p-1 flex items-center justify-center overflow-hidden">
                      {item.product.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.title}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-xs font-bold text-slate-400">No Img</span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                        {item.product.domain}
                      </span>
                      <h3 className="line-clamp-1 text-sm font-bold text-ink mt-1">
                        {item.product.title}
                      </h3>
                      <p className="text-lg font-black text-ink mt-1">
                        ₹{cur.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <a
                      href={storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary px-5 py-2.5 text-xs font-bold"
                    >
                      Buy Gift at Store ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
