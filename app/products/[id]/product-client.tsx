'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PriceChart } from '@/components/price-chart';
import { getAiPricePrediction } from '@/lib/ai-prediction';
import { StoreComparisonMatrix } from '@/components/store-comparison-matrix';
import { VariantSelector } from '@/components/variant-selector';
import { formatAffiliateUrl } from '@/lib/affiliate';

type Detail = {
  id: string;
  targetPrice?: number | null;
  thresholdPercentDrop?: number | null;
  notifyEmail: boolean;
  notifyPush: boolean;
  isActive: boolean;
  product: {
    id: string;
    title: string;
    url: string;
    domain: string;
    availabilityStatus: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER' | 'UNKNOWN';
    imageUrl?: string | null;
    currentPrice: number;
    priceHistory: { id: string; price: number; scrapedAt: string }[];
  };
};

export function ProductClient({ detail }: { detail: Detail }) {
  const router = useRouter();
  const [targetPrice, setTargetPrice] = useState(detail.targetPrice ? String(detail.targetPrice) : '');
  const [thresholdPercentDrop, setThresholdPercentDrop] = useState(
    detail.thresholdPercentDrop ? String(detail.thresholdPercentDrop) : ''
  );
  const [notifyEmail, setNotifyEmail] = useState(detail.notifyEmail);
  const [notifyPush, setNotifyPush] = useState(detail.notifyPush);
  const [isActive, setIsActive] = useState(detail.isActive);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const points = useMemo(
    () =>
      detail.product.priceHistory.map((row) => ({
        date: row.scrapedAt,
        price: Number(row.price)
      })),
    [detail.product.priceHistory]
  );

  // Calculate lowest and highest prices from history
  const analytics = useMemo(() => {
    const cur = Number(detail.product.currentPrice || 0);
    if (!points || points.length === 0) {
      return { current: cur, lowest: cur, highest: cur, savingsVsPeak: 0 };
    }
    const prices = points.map((p) => p.price);
    const lowest = Math.min(...prices, cur);
    const highest = Math.max(...prices, cur);
    const savingsVsPeak = highest > cur ? highest - cur : 0;
    return { current: cur, lowest, highest, savingsVsPeak };
  }, [detail.product.currentPrice, points]);

  const aiPrediction = useMemo(
    () => getAiPricePrediction(analytics.current, analytics.lowest, analytics.highest),
    [analytics]
  );

  const buyHref = useMemo(() => {
    const domain = detail.product.domain.toLowerCase();
    const searchFallback =
      domain.includes('amazon') || domain.includes('flipkart') || domain.includes('croma')
        ? `/api/go?q=${encodeURIComponent(detail.product.title)}&store=${encodeURIComponent(detail.product.domain)}`
        : null;

    if (detail.product.availabilityStatus !== 'IN_STOCK' && searchFallback) {
      return searchFallback;
    }

    return formatAffiliateUrl(detail.product.url, detail.product.domain);
  }, [detail.product.availabilityStatus, detail.product.domain, detail.product.title, detail.product.url]);

  async function save() {
    setSaving(true);
    setSavedSuccess(false);
    await fetch(`/api/user/products/${detail.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetPrice: targetPrice ? Number(targetPrice) : null,
        thresholdPercentDrop: thresholdPercentDrop ? Number(thresholdPercentDrop) : null,
        notifyEmail,
        notifyPush,
        isActive
      })
    });
    setSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {/* Product Header Card */}
      <section className="card overflow-hidden border border-slate-200/80 p-6 md:p-8 shadow-md">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-5 items-start">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
              {detail.product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.product.imageUrl} alt={detail.product.title} className="h-full w-full object-contain" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-bold text-slate-400">
                  No Image
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                {detail.product.domain}
              </span>
              <h1 className="mt-2 text-2xl font-black text-ink leading-snug md:text-3xl">
                {detail.product.title}
              </h1>
              <div className="mt-3 flex items-center gap-3">
                <span className="text-3xl font-black text-ink">
                  Rs {analytics.current.toLocaleString('en-IN')}
                </span>
                {analytics.savingsVsPeak > 0 && (
                  <span className="rounded-xl bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    Save Rs {analytics.savingsVsPeak.toLocaleString('en-IN')} vs Peak
                  </span>
                )}
              </div>
              <div className="mt-3">
                <div className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-bold shadow-sm ${aiPrediction.bgClass} ${aiPrediction.colorClass} ${aiPrediction.borderClass}`}>
                  <span>{aiPrediction.badgeLabel}</span>
                  <span className="text-slate-400">•</span>
                  <span className="font-medium text-slate-600">{aiPrediction.reasoning}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-col sm:flex-row gap-3">
            <a
              href={buyHref}
              target="_blank"
              rel="noreferrer"
              className="btn-primary text-center px-6 py-3"
            >
              {detail.product.availabilityStatus === 'IN_STOCK' ? 'Buy Now at Store ↗' : 'View Live Listing ↗'}
            </a>
          </div>
        </div>
      </section>

      {/* Analytics Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5 border-l-4 border-l-ink">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Current Live Price</p>
          <p className="mt-2 text-2xl font-black text-ink">
            Rs {analytics.current.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Updated automatically</p>
        </div>
        <div className="card p-5 border-l-4 border-l-emerald-500">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Lowest Recorded Low</p>
          <p className="mt-2 text-2xl font-black text-emerald-700">
            Rs {analytics.lowest.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-emerald-800">Best buying opportunity</p>
        </div>
        <div className="card p-5 border-l-4 border-l-amber-500">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Highest Recorded Peak</p>
          <p className="mt-2 text-2xl font-black text-slate-700">
            Rs {analytics.highest.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500">Maximum scraped price</p>
        </div>
        <div className="card p-5 border-l-4 border-l-aqua">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Peak Discount</p>
          <p className="mt-2 text-2xl font-black text-ink">
            {analytics.highest > 0
              ? `${(((analytics.highest - analytics.current) / analytics.highest) * 100).toFixed(1)}%`
              : '0%'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Drop percentage vs peak</p>
        </div>
      </div>

      {/* Price Trend Chart */}
      <PriceChart points={points} />

      {/* Multi-Store Comparison Matrix & Bank Card Offers */}
      <StoreComparisonMatrix
        currentDomain={detail.product.domain}
        currentPrice={analytics.current}
        productUrl={detail.product.url}
        productTitle={detail.product.title}
      />

      {/* Interactive Variant, Color & Storage Configuration Selector */}
      <VariantSelector
        basePrice={analytics.current}
        productTitle={detail.product.title}
      />

      {/* Alert Threshold & Notification Channels */}
      <section className="card space-y-6 p-6 md:p-8 border border-slate-200/80 shadow-md">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
            Notification Controls
          </span>
          <h2 className="text-xl font-black text-ink">Customize Alert Thresholds</h2>
          <p className="text-xs text-slate-500 mt-1">
            PricePulse checks prices automatically. Configure target prices or drop thresholds to receive alerts when your conditions are met.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Target Price Threshold (Rs)
            </label>
            <input
              className="input text-sm"
              title="Target price"
              placeholder="Example: 49999"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
            />
            <p className="text-xs text-slate-500">
              Trigger alert immediately when live price drops below or equal to this amount.
            </p>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Drop Percentage Threshold (%)
            </label>
            <input
              className="input text-sm"
              title="Drop threshold percentage"
              placeholder="Example: 10"
              value={thresholdPercentDrop}
              onChange={(e) => setThresholdPercentDrop(e.target.value)}
            />
            <p className="text-xs text-slate-500">
              Trigger alert when the price drops by at least this percentage between scrapes.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Delivery Channels & Active Status
          </h3>
          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-ink accent-ink"
              />
              Email Notifications
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={notifyPush}
                onChange={(e) => setNotifyPush(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-ink accent-ink"
              />
              Web Push Notifications
            </label>
            <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-ink accent-ink"
              />
              Tracking Active
            </label>
          </div>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button className="btn-primary px-8 py-3 text-sm font-bold shadow-sm" onClick={save} disabled={saving}>
            {saving ? 'Saving Changes...' : 'Save Alert Settings'}
          </button>
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-700 animate-pulse">
              ✓ Alert preferences saved successfully!
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
