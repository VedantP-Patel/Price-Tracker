'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Download, Search, Share2, Trash2 } from 'lucide-react';
import { AddProductForm } from '@/components/add-product-form';
import { ProductCard } from '@/components/product-card';
import { useUi } from '@/components/providers';
import { sanitizeCsvCell } from '@/lib/csv';

type Row = {
  id: string;
  targetPrice?: number | null;
  product: {
    id: string;
    url: string;
    title: string;
    domain: string;
    currentPrice: number;
    originalPrice?: number | null;
    lowestPrice: number;
    highestPrice: number;
    previousPrice?: number | null;
    imageUrl?: string | null;
    lastCheckedAt?: string | null;
  };
};

export function DashboardClient({
  userId,
  isWishlistPublic,
}: {
  userId: string;
  isWishlistPublic: boolean;
}) {
  const { toast, confirm } = useUi();
  const searchParams = useSearchParams();
  const addUrlParam = searchParams.get('addUrl') || '';

  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recent' | 'drop' | 'price'>('recent');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/user/products');
      const data = res.ok ? await res.json() : [];
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/user/products')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (active) setItems(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  async function bulkDelete() {
    if (!selectedIds.length) return;
    const confirmed = await confirm({
      title: `Remove ${selectedIds.length} tracked product${selectedIds.length > 1 ? 's' : ''}?`,
      description:
        'This removes the items and their alert thresholds from your watchlist.',
      confirmLabel: 'Remove Selected',
      destructive: true,
    });
    if (!confirmed) return;

    await Promise.all(
      selectedIds.map((id) =>
        fetch(`/api/user/products/${id}`, { method: 'DELETE' }).catch(() => null)
      )
    );
    setSelectedIds([]);
    toast('Selected items removed from watchlist.', 'success');
    load();
  }

  async function copyShareLink() {
    if (!isWishlistPublic) {
      toast('Enable "Public Wishlist" in Settings before sharing your wishlist URL.', 'info');
      return;
    }
    const shareUrl = `${window.location.origin}/wishlist/${userId}`;
    await navigator.clipboard.writeText(shareUrl);
    toast('Public wishlist link copied to clipboard.', 'success');
  }

  const stats = useMemo(() => {
    const total = items.length;
    let drops = 0;
    let targetsMet = 0;
    let totalSavings = 0;

    items.forEach((item) => {
      const cur = Number(item.product.currentPrice || 0);
      const prev = item.product.previousPrice ? Number(item.product.previousPrice) : null;
      if (prev && cur > 0 && cur < prev) {
        drops += 1;
        totalSavings += prev - cur;
      }
      if (item.targetPrice && cur > 0 && cur <= Number(item.targetPrice)) {
        targetsMet += 1;
      }
    });

    return { total, drops, targetsMet, totalSavings };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (selectedStore !== 'all') {
          const dom = item.product.domain.toLowerCase();
          if (selectedStore === 'amazon' && !dom.includes('amazon')) return false;
          if (selectedStore === 'flipkart' && !dom.includes('flipkart')) return false;
          if (selectedStore === 'croma' && !dom.includes('croma')) return false;
          if (selectedStore === 'reliance' && !dom.includes('reliancedigital')) return false;
          if (
            selectedStore === 'brand' &&
            (dom.includes('amazon') ||
              dom.includes('flipkart') ||
              dom.includes('croma') ||
              dom.includes('reliancedigital'))
          ) {
            return false;
          }
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            item.product.title.toLowerCase().includes(q) ||
            item.product.domain.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price') {
          return Number(a.product.currentPrice) - Number(b.product.currentPrice);
        }
        if (sortBy === 'drop') {
          const aCur = Number(a.product.currentPrice);
          const aPrev = a.product.previousPrice ? Number(a.product.previousPrice) : aCur;
          const aDrop = aPrev ? ((aPrev - aCur) / aPrev) * 100 : 0;

          const bCur = Number(b.product.currentPrice);
          const bPrev = b.product.previousPrice ? Number(b.product.previousPrice) : bCur;
          const bDrop = bPrev ? ((bPrev - bCur) / bPrev) * 100 : 0;
          return bDrop - aDrop;
        }
        return 0;
      });
  }, [items, selectedStore, searchQuery, sortBy]);

  function exportWishlistCsv() {
    if (!items.length) return;
    const headers = [
      'Title',
      'Store Domain',
      'Current Price (INR)',
      'Original Price (INR)',
      'Target Price (INR)',
      'Store URL',
    ];
    const rows = items.map((i) =>
      [
        sanitizeCsvCell(i.product.title),
        sanitizeCsvCell(i.product.domain),
        sanitizeCsvCell(i.product.currentPrice),
        sanitizeCsvCell(i.product.originalPrice ?? ''),
        sanitizeCsvCell(i.targetPrice ?? ''),
        sanitizeCsvCell(i.product.url),
      ].join(',')
    );

    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pricepulse_watchlist_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast('CSV exported safely.', 'success');
  }

  return (
    <div className="space-y-6">
      {/* KPI Ledger Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Tracked Items
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            {stats.total}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recent Drops
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {stats.drops}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Targets Reached
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {stats.targetsMet}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Drop Savings
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            ₹{Math.round(stats.totalSavings).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <AddProductForm key={addUrlParam} onCreated={load} initialUrl={addUrlParam} />

      {/* Filter & Actions Bar */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'amazon', label: 'Amazon' },
            { id: 'flipkart', label: 'Flipkart' },
            { id: 'croma', label: 'Croma' },
            { id: 'reliance', label: 'Reliance' },
            { id: 'brand', label: 'Brands' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStore(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedStore === tab.id
                  ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Filter watchlist..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input py-1.5 pl-8 text-xs sm:w-48"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'drop' | 'price')}
            className="input w-auto py-1.5 text-xs"
          >
            <option value="recent">Recently checked</option>
            <option value="drop">Biggest drop %</option>
            <option value="price">Lowest price</option>
          </select>

          <button
            type="button"
            onClick={copyShareLink}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>

          <button
            type="button"
            onClick={exportWishlistCsv}
            disabled={!items.length}
            className="btn-secondary px-3 py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="surface-card flex items-center justify-between bg-slate-900 p-4 text-white dark:bg-slate-800">
          <span className="text-xs font-semibold">
            {selectedIds.length} item{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={bulkDelete}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="surface-card h-44 animate-pulse p-5">
              <div className="h-4 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-6 h-7 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {items.length === 0 ? 'Your watchlist is empty' : 'No matching products'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 dark:text-slate-400">
            {items.length === 0
              ? 'Paste a product link above or pick one of the sample URLs to begin tracking live price changes.'
              : 'Adjust your store filter or search query to see your tracked items.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              <div key={item.id} className="relative">
                <label className="absolute right-4 bottom-4 z-10 inline-flex items-center">
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.product.title}`}
                    checked={isSelected}
                    onChange={() => toggleSelect(item.id)}
                    className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-teal-600"
                  />
                </label>
                <ProductCard
                  trackingId={item.id}
                  title={item.product.title}
                  domain={item.product.domain}
                  currentPrice={Number(item.product.currentPrice || 0)}
                  previousPrice={item.product.previousPrice}
                  lowestPrice={Number(item.product.lowestPrice || 0)}
                  highestPrice={Number(item.product.highestPrice || 0)}
                  originalPrice={item.product.originalPrice}
                  targetPrice={item.targetPrice}
                  imageUrl={item.product.imageUrl}
                  checkedAt={item.product.lastCheckedAt}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
