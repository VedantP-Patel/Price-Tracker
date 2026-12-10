'use client';

import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, ChevronRight, Package } from 'lucide-react';
import { getAiPricePrediction } from '@/lib/ai-prediction';

dayjs.extend(relativeTime);

type ProductCardProps = {
  trackingId: string;
  title: string;
  domain: string;
  currentPrice: number;
  previousPrice?: number | null;
  lowestPrice?: number;
  highestPrice?: number;
  originalPrice?: number | null;
  targetPrice?: number | null;
  imageUrl?: string | null;
  checkedAt?: string | null;
  selected?: boolean;
  onToggleSelect?: () => void;
};

function getStoreLabel(domain: string) {
  const lower = domain.toLowerCase();
  if (lower.includes('amazon')) return 'Amazon';
  if (lower.includes('flipkart')) return 'Flipkart';
  if (lower.includes('croma')) return 'Croma';
  if (lower.includes('reliancedigital')) return 'Reliance Digital';
  return domain;
}

export function ProductCard({
  trackingId,
  title,
  domain,
  currentPrice,
  previousPrice,
  lowestPrice,
  highestPrice,
  originalPrice,
  targetPrice,
  imageUrl,
  checkedAt,
  selected = false,
  onToggleSelect,
}: ProductCardProps) {
  const hasPrev = typeof previousPrice === 'number' && previousPrice > 0 && previousPrice !== currentPrice;
  const delta = hasPrev ? currentPrice - previousPrice! : 0;
  const deltaPct = hasPrev ? (delta / previousPrice!) * 100 : 0;

  const prediction = getAiPricePrediction(
    currentPrice,
    lowestPrice ?? currentPrice,
    highestPrice ?? currentPrice,
    originalPrice
  );

  const targetMet = Boolean(targetPrice && currentPrice > 0 && currentPrice <= targetPrice);

  return (
    <div className="surface-card group flex flex-col justify-between p-5 transition-shadow hover:shadow-lg">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2 text-xs">
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {getStoreLabel(domain)}
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-slate-400 dark:text-slate-500">
              {checkedAt ? dayjs(checkedAt).fromNow() : 'Pending check'}
            </span>
            {onToggleSelect && (
              <input
                type="checkbox"
                aria-label={`Select ${title}`}
                checked={selected}
                onChange={() => onToggleSelect()}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-teal-600"
              />
            )}
          </div>
        </div>

        <Link href={`/products/${trackingId}`} className="flex gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-700">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt={title} className="h-full w-full object-contain" />
            ) : (
              <Package className="h-6 w-6 text-slate-300" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition-colors group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-400">
              {title}
            </h3>

            <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
              <span className="tabular-nums text-xl font-extrabold text-slate-900 dark:text-slate-100">
                {currentPrice > 0 ? `₹${Math.round(currentPrice).toLocaleString('en-IN')}` : 'Pending'}
              </span>

              {hasPrev && (
                <span
                  className={`tabular-nums inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-bold ${
                    delta < 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {delta < 0 ? (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  )}
                  {Math.abs(deltaPct).toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        </Link>
      </div>

      <Link
        href={`/products/${trackingId}`}
        className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${prediction.bgClass} ${prediction.colorClass} ${prediction.borderClass}`}
          >
            {prediction.badgeLabel}
          </span>
          {targetMet && (
            <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
              Target met
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition-transform group-hover:translate-x-0.5 dark:text-slate-400">
          Inspect
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </div>
  );
}
