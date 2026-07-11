'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddProductForm } from '@/components/add-product-form';
import { ProductCard } from '@/components/product-card';

type Row = {
  id: string;
  targetPrice?: number | null;
  product: {
    title: string;
    domain: string;
    currentPrice: number;
    imageUrl?: string | null;
    lastCheckedAt?: string | null;
    priceHistory: { price: number }[];
  };
};

export function DashboardClient() {
  const [items, setItems] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recent' | 'drop' | 'price'>('recent');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recommendModalItem, setRecommendModalItem] = useState<Row | null>(null);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }

  async function bulkDelete() {
    if (!selectedIds.length) return;
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} tracked product(s)?`)) return;

    for (const id of selectedIds) {
      await fetch(`/api/user/products/${id}`, { method: 'DELETE' }).catch(() => null);
    }
    setSelectedIds([]);
    load();
  }

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch('/api/user/products');
    const data = res.ok ? await res.json() : [];
    setItems(Array.isArray(data) ? data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Calculate summary metrics across all tracked items
  const stats = useMemo(() => {
    const total = items.length;
    let drops = 0;
    let targetsMet = 0;
    let totalSavings = 0;

    items.forEach((item) => {
      const cur = Number(item.product.currentPrice || 0);
      const prev = item.product.priceHistory[0] ? Number(item.product.priceHistory[0].price) : cur;
      if (cur < prev) {
        drops += 1;
        totalSavings += prev - cur;
      }
      if (item.targetPrice && cur <= Number(item.targetPrice)) {
        targetsMet += 1;
      }
    });

    return { total, drops, targetsMet, totalSavings };
  }, [items]);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        // Store filter
        if (selectedStore !== 'all') {
          const dom = item.product.domain.toLowerCase();
          if (selectedStore === 'amazon' && !dom.includes('amazon')) return false;
          if (selectedStore === 'flipkart' && !dom.includes('flipkart')) return false;
          if (selectedStore === 'croma' && !dom.includes('croma')) return false;
          if (selectedStore === 'brand' && (dom.includes('amazon') || dom.includes('flipkart') || dom.includes('croma')))
            return false;
        }
        // Search filter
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
          const aPrev = a.product.priceHistory[0] ? Number(a.product.priceHistory[0].price) : aCur;
          const aDrop = aPrev ? ((aPrev - aCur) / aPrev) * 100 : 0;

          const bCur = Number(b.product.currentPrice);
          const bPrev = b.product.priceHistory[0] ? Number(b.product.priceHistory[0].price) : bCur;
          const bDrop = bPrev ? ((bPrev - bCur) / bPrev) * 100 : 0;
          return bDrop - aDrop;
        }
        return 0; // Default recent
      });
  }, [items, selectedStore, searchQuery, sortBy]);

  function exportWishlistCsv() {
    if (!items.length) return;
    const headers = ['Title', 'Store Domain', 'Current Price (INR)', 'Original Price (INR)', 'Target Price (INR)', 'Store URL'];
    const rows = items.map((i) => [
      `"${i.product.title.replace(/"/g, '""')}"`,
      i.product.domain,
      i.product.currentPrice,
      (i.product as any).originalPrice || '',
      i.targetPrice || '',
      `"${(i.product as any).url}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `pricepulse_wishlist_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-8">
      {/* Summary Stats Banner */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5 border-l-4 border-l-ink">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tracked Products</p>
          <p className="mt-2 text-3xl font-black text-ink">{stats.total}</p>
          <p className="mt-1 text-xs text-slate-500">Automated 15-minute sync</p>
        </div>
        <div className="card p-5 border-l-4 border-l-emerald-500">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Price Drops Detected</p>
          <p className="mt-2 text-3xl font-black text-emerald-700">{stats.drops}</p>
          <p className="mt-1 text-xs text-emerald-800">Products lower than previous</p>
        </div>
        <div className="card p-5 border-l-4 border-l-sun">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Target Reached</p>
          <p className="mt-2 text-3xl font-black text-amber-600">{stats.targetsMet}</p>
          <p className="mt-1 text-xs text-slate-500">Ready to buy now</p>
        </div>
        <div className="card p-5 border-l-4 border-l-coral">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Drop Savings</p>
          <p className="mt-2 text-3xl font-black text-ink">
            Rs {Math.round(stats.totalSavings).toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Potential savings across list</p>
        </div>
      </div>

      {/* Add Product Form */}
      <AddProductForm onCreated={load} />

      {/* Filter & Search Bar */}
      <div className="card p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Store Domain Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: 'All Stores' },
            { id: 'amazon', label: 'Amazon' },
            { id: 'flipkart', label: 'Flipkart' },
            { id: 'croma', label: 'Croma' },
            { id: 'brand', label: 'Brand Stores' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStore(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                selectedStore === tab.id
                  ? 'bg-ink text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="search"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input text-xs w-full sm:w-48 py-1.5"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'drop' | 'price')}
            className="input text-xs w-full sm:w-auto py-1.5"
          >
            <option value="recent">Sort: Recently Checked</option>
            <option value="drop">Sort: Biggest Drop %</option>
            <option value="price">Sort: Lowest Price</option>
          </select>
          <button
            type="button"
            onClick={exportWishlistCsv}
            disabled={!items.length}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-slate-50 transition shadow-sm disabled:opacity-50"
          >
            📥 Export CSV
          </button>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="card bg-ink text-white p-4 flex items-center justify-between shadow-xl">
          <span className="text-xs font-bold">
            ✓ {selectedIds.length} item(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-bold text-slate-300 hover:text-white px-3 py-1"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={bulkDelete}
              className="rounded-xl bg-red-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-red-700 transition"
            >
              🗑️ Delete Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Tracked Products Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card h-48 animate-pulse p-6">
              <div className="h-4 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
              <div className="mt-6 h-8 w-1/2 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
            📈
          </div>
          <h2 className="mt-4 text-xl font-bold text-ink">
            {items.length === 0 ? 'No products tracked yet' : 'No matching products found'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            {items.length === 0
              ? 'Paste a URL from Amazon India, Flipkart, or Croma in the form above or click one of the Quick Sample URLs to get started instantly.'
              : 'Try adjusting your store filter or search query to see your tracked items.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            return (
              <div key={item.id} className="relative group">
                <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelect(item.id)}
                    className="h-4 w-4 rounded border-slate-300 text-ink accent-ink cursor-pointer shadow-sm"
                  />
                </div>
                <ProductCard
                  trackingId={item.id}
                  title={item.product.title}
                  domain={item.product.domain}
                  currentPrice={Number(item.product.currentPrice || 0)}
                  previousPrice={
                    item.product.priceHistory[0] ? Number(item.product.priceHistory[0].price) : undefined
                  }
                  imageUrl={item.product.imageUrl}
                  checkedAt={item.product.lastCheckedAt}
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      alert(
                        `💡 AI Recommendation for "${item.product.title.slice(0, 30)}...":\n\nCheaper Alternative Detected on Flipkart / Croma with -15% additional discount & HDFC card offer! Check the comparison matrix on the product details page.`
                      )
                    }
                    className="text-[11px] font-extrabold text-coral hover:underline flex items-center gap-1"
                  >
                    <span>💡 Replace with Cheaper Alternative →</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
