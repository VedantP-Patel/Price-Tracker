'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ExternalLink, Plus, RefreshCw, TrendingDown } from 'lucide-react';
import { useUi } from '@/components/providers';

interface DealItem {
  id: string;
  title: string;
  domain: string;
  url: string;
  imageUrl?: string | null;
  currentPrice: number;
  originalPrice: number;
  dropPercent: number;
  aiAction: string;
  aiScore: number;
  aiReason: string;
  trackerCount: number;
  lastCheckedAt?: string | null;
  isFallback?: boolean;
}

const FALLBACK_CATALOG: DealItem[] = [
  {
    id: 'catalog-sony-xm5',
    title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones (Black)',
    domain: 'amazon.in',
    url: 'https://www.amazon.in/dp/B09XS7JWHH',
    currentPrice: 24989,
    originalPrice: 34990,
    dropPercent: 29,
    aiAction: 'BUY_NOW',
    aiScore: 92,
    aiReason: 'Sample catalog entry — click Verify Live to pull current store price.',
    trackerCount: 0,
    isFallback: true,
  },
  {
    id: 'catalog-iphone-15',
    title: 'Apple iPhone 15 (128 GB) — Black',
    domain: 'amazon.in',
    url: 'https://www.amazon.in/dp/B0CHX1W1XY',
    currentPrice: 65499,
    originalPrice: 79900,
    dropPercent: 18,
    aiAction: 'GOOD_PRICE',
    aiScore: 84,
    aiReason: 'Sample catalog entry — click Verify Live to pull current store price.',
    trackerCount: 0,
    isFallback: true,
  },
  {
    id: 'catalog-macbook-m2',
    title: 'Apple MacBook Air M2 13-inch (8GB RAM, 256GB SSD)',
    domain: 'amazon.in',
    url: 'https://www.amazon.in/dp/B0B3ULHVW9',
    currentPrice: 89990,
    originalPrice: 114900,
    dropPercent: 22,
    aiAction: 'BUY_NOW',
    aiScore: 88,
    aiReason: 'Sample catalog entry — click Verify Live to pull current store price.',
    trackerCount: 0,
    isFallback: true,
  },
];

export function DealsClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const router = useRouter();
  const { toast } = useUi();

  const [deals, setDeals] = useState<DealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [trackedIds, setTrackedIds] = useState<string[]>([]);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifiedNote, setVerifiedNote] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/deals')
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data?.deals) ? data.deals : [];
        setDeals(list.length > 0 ? list : FALLBACK_CATALOG);
      })
      .catch(() => setDeals(FALLBACK_CATALOG))
      .finally(() => setLoading(false));
  }, []);

  async function handleTrackDeal(deal: DealItem) {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    setTrackedIds((prev) => [...prev, deal.id]);
    const res = await fetch('/api/user/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: deal.url,
        targetPrice: deal.currentPrice,
      }),
    }).catch(() => null);

    if (res && res.ok) {
      toast(`Added "${deal.title.slice(0, 36)}" to your watchlist.`, 'success');
    } else {
      setTrackedIds((prev) => prev.filter((id) => id !== deal.id));
      toast('Could not add product to watchlist.', 'error');
    }
  }

  async function handleVerifyLive(deal: DealItem) {
    setVerifyingId(deal.id);
    try {
      const res = await fetch('/api/deals/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dealId: deal.id, url: deal.url }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast(data.error || 'Store blocked live verification right now.', 'error');
        return;
      }

      setDeals((prev) =>
        prev.map((d) =>
          d.id === deal.id
            ? {
                ...d,
                currentPrice: data.verifiedPrice,
                originalPrice: data.originalPrice || d.originalPrice,
                isFallback: false,
              }
            : d
        )
      );
      setVerifiedNote((prev) => ({ ...prev, [deal.id]: data.message }));
      toast(data.message, 'success');
    } catch {
      toast('Network error while verifying live price.', 'error');
    } finally {
      setVerifyingId(null);
    }
  }

  const isCatalogFallback = deals.length > 0 && deals.every((d) => d.isFallback);

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-col justify-between gap-4 p-6 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Live Tracked Deals
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
            {isCatalogFallback
              ? 'No database products tracked yet — showing reference catalog items. Use "Verify Live" to run a real-time scrape check.'
              : 'Top price drops ranked directly from live tracked products in PostgreSQL.'}
          </p>
        </div>

        <Link href={isAuthenticated ? '/dashboard' : '/signup'} className="btn-primary shrink-0 text-xs">
          {isAuthenticated ? 'Add Custom URL' : 'Create Free Account'}
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="surface-card h-52 animate-pulse p-6" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {deals.map((deal) => {
            const isTracked = trackedIds.includes(deal.id);
            const isVerifying = verifyingId === deal.id;
            const liveMsg = verifiedNote[deal.id];

            return (
              <div key={deal.id} className="surface-card flex flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {deal.domain}
                    </span>
                    {deal.dropPercent > 0 && (
                      <span className="tabular-nums inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <TrendingDown className="h-3.5 w-3.5" />
                        -{deal.dropPercent}%
                      </span>
                    )}
                  </div>

                  <h2 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 dark:text-slate-100">
                    {deal.title}
                  </h2>

                  <div className="mt-3 flex items-baseline gap-2.5">
                    <span className="tabular-nums text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                      ₹{deal.currentPrice.toLocaleString('en-IN')}
                    </span>
                    {deal.originalPrice > deal.currentPrice && (
                      <span className="tabular-nums text-xs text-slate-400 line-through">
                        ₹{deal.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    {liveMsg || deal.aiReason}
                  </p>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleVerifyLive(deal)}
                      disabled={isVerifying}
                      className="btn-secondary px-3 py-2 text-xs"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                      {isVerifying ? 'Checking' : 'Verify Live'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTrackDeal(deal)}
                      disabled={isTracked}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      {isTracked ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Tracked
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Track
                        </>
                      )}
                    </button>
                  </div>

                  <a
                    href={`/api/go?url=${encodeURIComponent(deal.url)}&store=${encodeURIComponent(deal.domain)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Open Store Listing
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
