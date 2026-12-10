'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import { ExternalLink, Package, RefreshCw, Save, Trash2 } from 'lucide-react';
import { PriceChart } from '@/components/price-chart';
import { PriceHistoryTable } from '@/components/price-history-table';
import { useUi } from '@/components/providers';
import { StoreComparisonMatrix } from '@/components/store-comparison-matrix';
import { getAiPricePrediction } from '@/lib/ai-prediction';
import { formatAffiliateUrl } from '@/lib/affiliate';

type Detail = {
  id: string;
  targetPrice?: number | null;
  thresholdPercentDrop?: number | null;
  notifyOnAnyDrop: boolean;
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
    originalPrice?: number | null;
    lowestPrice: number;
    highestPrice: number;
    lastCheckedAt?: string | null;
    priceHistory: { id: string; price: number; availability: string; scrapedAt: string }[];
  };
};

export function ProductClient({ detail }: { detail: Detail }) {
  const router = useRouter();
  const { toast, confirm } = useUi();

  const [targetPrice, setTargetPrice] = useState(
    detail.targetPrice ? String(detail.targetPrice) : ''
  );
  const [thresholdPercentDrop, setThresholdPercentDrop] = useState(
    detail.thresholdPercentDrop ? String(detail.thresholdPercentDrop) : ''
  );
  const [notifyOnAnyDrop, setNotifyOnAnyDrop] = useState(detail.notifyOnAnyDrop);
  const [notifyEmail, setNotifyEmail] = useState(detail.notifyEmail);
  const [notifyPush, setNotifyPush] = useState(detail.notifyPush);
  const [isActive, setIsActive] = useState(detail.isActive);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const points = useMemo(
    () =>
      detail.product.priceHistory.map((row) => ({
        date: row.scrapedAt,
        price: Number(row.price),
      })),
    [detail.product.priceHistory]
  );

  const analytics = useMemo(() => {
    const cur = Number(detail.product.currentPrice || 0);
    const prices = points.map((p) => p.price).filter((p) => p > 0);
    const lowest = Math.min(
      ...[detail.product.lowestPrice, ...prices, cur].filter((p) => p > 0),
      cur
    );
    const highest = Math.max(
      ...[detail.product.highestPrice, detail.product.originalPrice || 0, ...prices, cur].filter(
        (p) => p > 0
      ),
      cur
    );
    const savingsVsPeak = highest > cur ? highest - cur : 0;
    return { current: cur, lowest, highest, savingsVsPeak, prices };
  }, [detail.product, points]);

  const prediction = useMemo(
    () =>
      getAiPricePrediction(
        analytics.current,
        analytics.lowest,
        analytics.highest,
        detail.product.originalPrice,
        analytics.prices
      ),
    [analytics, detail.product.originalPrice]
  );

  const buyHref = useMemo(() => {
    if (detail.product.availabilityStatus === 'OUT_OF_STOCK') {
      return `/api/go?q=${encodeURIComponent(detail.product.title)}&store=${encodeURIComponent(detail.product.domain)}`;
    }
    return formatAffiliateUrl(detail.product.url, detail.product.domain);
  }, [detail.product]);

  async function saveSettings() {
    setSaving(true);
    try {
      const res = await fetch(`/api/user/products/${detail.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetPrice: targetPrice.trim() ? Number(targetPrice) : null,
          thresholdPercentDrop: thresholdPercentDrop.trim() ? Number(thresholdPercentDrop) : null,
          notifyOnAnyDrop,
          notifyEmail,
          notifyPush,
          isActive,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Unable to save settings');
      }
      toast('Alert preferences saved.', 'success');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function refreshNow() {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/user/products/${detail.id}/refresh`, { method: 'POST' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Refresh failed');
      }
      toast(
        `Live price updated (${body.engine}): ₹${Number(body.currentPrice || 0).toLocaleString('en-IN')}`,
        'success'
      );
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not refresh price', 'error');
    } finally {
      setRefreshing(false);
    }
  }

  async function deleteItem() {
    const ok = await confirm({
      title: 'Stop tracking this product?',
      description: 'This removes the item from your personal watchlist.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/user/products/${detail.id}`, { method: 'DELETE' });
    if (res.ok) {
      toast('Product removed.', 'success');
      router.push('/dashboard');
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <section className="surface-card p-6 md:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-5">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700">
              {detail.product.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={detail.product.imageUrl}
                  alt={detail.product.title}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Package className="h-8 w-8 text-slate-300" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {detail.product.domain}
                </span>
                <span>·</span>
                <span>{detail.product.availabilityStatus.replace('_', ' ')}</span>
                {detail.product.lastCheckedAt && (
                  <>
                    <span>·</span>
                    <span>Checked {dayjs(detail.product.lastCheckedAt).format('DD MMM, HH:mm')}</span>
                  </>
                )}
              </div>

              <h1 className="mt-2 text-xl font-extrabold leading-snug text-slate-900 dark:text-slate-100 sm:text-2xl">
                {detail.product.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-baseline gap-3">
                <span className="tabular-nums text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                  {analytics.current > 0
                    ? `₹${analytics.current.toLocaleString('en-IN')}`
                    : 'Pending'}
                </span>
                {analytics.savingsVsPeak > 0 && (
                  <span className="tabular-nums rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    ₹{analytics.savingsVsPeak.toLocaleString('en-IN')} below peak
                  </span>
                )}
              </div>

              <div
                className={`mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${prediction.bgClass} ${prediction.colorClass} ${prediction.borderClass}`}
              >
                <span className="font-bold">{prediction.badgeLabel}</span>
                <span>·</span>
                <span>{prediction.reasoning}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5">
            <button
              type="button"
              onClick={refreshNow}
              disabled={refreshing}
              className="btn-secondary"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Checking...' : 'Check Now'}
            </button>
            <a href={buyHref} target="_blank" rel="noreferrer" className="btn-primary">
              Open Store
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Metrics Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Current Price
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            ₹{analytics.current.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recorded Low
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            ₹{analytics.lowest.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Recorded Peak
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-800 dark:text-slate-200">
            ₹{analytics.highest.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            EWMA Fair Value
          </p>
          <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            ₹{prediction.ewmaPrice.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <PriceChart
        points={points}
        targetPrice={targetPrice.trim() ? Number(targetPrice) : null}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <StoreComparisonMatrix
          currentDomain={detail.product.domain}
          currentPrice={analytics.current}
          productUrl={detail.product.url}
          productTitle={detail.product.title}
        />
        <PriceHistoryTable rows={detail.product.priceHistory} />
      </div>

      {/* Alert Controls */}
      <section className="surface-card space-y-6 p-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Alert Thresholds &amp; Channels
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Receive notifications across Email, Web Push, Telegram, Discord, Slack, and ntfy when conditions trigger.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Price (₹)
            </label>
            <input
              type="number"
              className="input mt-1.5"
              placeholder="e.g. 49999"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Drop Percentage (%)
            </label>
            <input
              type="number"
              className="input mt-1.5"
              placeholder="e.g. 10"
              value={thresholdPercentDrop}
              onChange={(e) => setThresholdPercentDrop(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 border-t border-slate-200 pt-5 dark:border-slate-800">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={notifyOnAnyDrop}
              onChange={(e) => setNotifyOnAnyDrop(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            Alert on any drop from current price
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            Email alerts
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={notifyPush}
              onChange={(e) => setNotifyPush(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            Browser push alerts
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-teal-600"
            />
            Tracking active
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="btn-primary" onClick={saveSettings} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>

          <button
            type="button"
            onClick={deleteItem}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove from Watchlist
          </button>
        </div>
      </section>
    </div>
  );
}
