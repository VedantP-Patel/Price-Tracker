'use client';

import { FormEvent, useState } from 'react';
import { ChevronDown, Globe, Plus, Sparkles } from 'lucide-react';
import { detectPlatform } from '@/lib/platform';
import { useUi } from '@/components/providers';

const SAMPLE_URLS = [
  {
    label: 'Sony WH-1000XM5 (Amazon)',
    url: 'https://www.amazon.in/dp/B09XS7JWHH',
    target: '22990',
    drop: '10',
  },
  {
    label: 'Apple iPhone 15 128GB (Amazon)',
    url: 'https://www.amazon.in/dp/B0CHX1W1XY',
    target: '59999',
    drop: '12',
  },
  {
    label: 'MacBook Air M2 (Amazon)',
    url: 'https://www.amazon.in/dp/B0B3ULHVW9',
    target: '84990',
    drop: '10',
  },
];

const PLATFORM_LABELS: Record<string, string> = {
  amazon: 'Amazon',
  flipkart: 'Flipkart',
  croma: 'Croma',
  reliancedigital: 'Reliance Digital',
  official: 'Brand Store',
};

export function AddProductForm({
  onCreated,
  initialUrl = '',
}: {
  onCreated: () => void;
  initialUrl?: string;
}) {
  const { toast } = useUi();
  const [url, setUrl] = useState(initialUrl);
  const [targetPrice, setTargetPrice] = useState('');
  const [thresholdPercentDrop, setThresholdPercentDrop] = useState('');
  const [notifyOnAnyDrop, setNotifyOnAnyDrop] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(Boolean(initialUrl));

  const detectedPlatform = url.trim() ? detectPlatform(url.trim()) : null;

  function applySample(sample: (typeof SAMPLE_URLS)[0]) {
    setUrl(sample.url);
    setTargetPrice(sample.target);
    setThresholdPercentDrop(sample.drop);
    setIsExpanded(true);
    setError(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const parsedTarget = targetPrice.trim() ? Number(targetPrice) : null;
      const parsedDrop = thresholdPercentDrop.trim() ? Number(thresholdPercentDrop) : null;

      const response = await fetch('/api/user/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          targetPrice: parsedTarget,
          thresholdPercentDrop: parsedDrop,
          notifyOnAnyDrop,
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.error || 'Unable to start tracking this URL');
      }

      setUrl('');
      setTargetPrice('');
      setThresholdPercentDrop('');
      if (body?.scrapeStatus?.success === false) {
        toast(
          'Added to watchlist. Initial live fetch was blocked by store — scheduled checks will retry.',
          'info'
        );
      } else {
        toast('Product added and live price fetched.', 'success');
      }
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="surface-card p-6">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Track a Product URL
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Supported stores: Amazon, Flipkart, Croma, Reliance Digital, Apple, Samsung, Nike, Sony.
          </p>
        </div>

        {url.trim() && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              detectedPlatform
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {detectedPlatform
              ? `${PLATFORM_LABELS[detectedPlatform]} supported`
              : 'Unsupported domain'}
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="url"
            required
            aria-label="Product URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.amazon.in/dp/... or https://www.flipkart.com/..."
            className="input flex-1"
          />
          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="btn-primary shrink-0 px-6"
          >
            <Plus className="h-4 w-4" />
            {loading ? 'Fetching price...' : 'Track Product'}
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            />
            Optional alert thresholds (target price or % drop)
          </button>

          {isExpanded && (
            <div className="mt-3 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    placeholder="e.g. 49999"
                    className="input mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Drop Percentage (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step="any"
                    value={thresholdPercentDrop}
                    onChange={(e) => setThresholdPercentDrop(e.target.value)}
                    placeholder="e.g. 10"
                    className="input mt-1.5"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={notifyOnAnyDrop}
                  onChange={(e) => setNotifyOnAnyDrop(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-teal-600"
                />
                Alert me if price drops by any amount from current price
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Sparkles className="h-3 w-3" />
            Samples:
          </span>
          {SAMPLE_URLS.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => applySample(item)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
          >
            {error}
          </div>
        )}
      </form>
    </div>
  );
}
