import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import Link from 'next/link';
import { getAiPricePrediction } from '@/lib/ai-prediction';

dayjs.extend(relativeTime);

type ProductCardProps = {
  trackingId: string;
  title: string;
  domain: string;
  currentPrice: number;
  previousPrice?: number;
  imageUrl?: string | null;
  checkedAt?: string | null;
};

function getDomainBadge(domain: string) {
  const lower = domain.toLowerCase();
  if (lower.includes('amazon')) {
    return {
      label: 'Amazon India',
      badge: 'bg-[#FF9900]/15 text-[#D97706] border-[#FF9900]/30',
      accent: 'border-l-[#FF9900]'
    };
  }
  if (lower.includes('flipkart')) {
    return {
      label: 'Flipkart',
      badge: 'bg-[#2874F0]/15 text-[#1D4ED8] border-[#2874F0]/30',
      accent: 'border-l-[#2874F0]'
    };
  }
  if (lower.includes('croma')) {
    return {
      label: 'Croma',
      badge: 'bg-[#00B4A0]/15 text-[#008B7A] border-[#00B4A0]/30',
      accent: 'border-l-[#00B4A0]'
    };
  }
  return {
    label: domain,
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    accent: 'border-l-slate-400'
  };
}

export function ProductCard({
  trackingId,
  title,
  domain,
  currentPrice,
  previousPrice,
  imageUrl,
  checkedAt
}: ProductCardProps) {
  const delta = previousPrice ? currentPrice - previousPrice : 0;
  const deltaPct = previousPrice ? (delta / previousPrice) * 100 : 0;
  const storeInfo = getDomainBadge(domain);

  const aiPrediction = getAiPricePrediction(currentPrice, currentPrice, previousPrice || currentPrice);

  return (
    <Link
      href={`/products/${trackingId}`}
      className={`card group block overflow-hidden border-l-4 ${storeInfo.accent} p-5 transition-all hover:translate-y-[-3px] hover:shadow-lg`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${storeInfo.badge}`}
        >
          {storeInfo.label}
        </span>
        <span className="text-[11px] font-semibold text-slate-400">
          {checkedAt ? dayjs(checkedAt).fromNow() : 'New'}
        </span>
      </div>

      <div className="flex gap-4">
        {/* Product Image */}
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-white p-1 shadow-sm transition group-hover:scale-105">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt={title} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-lg bg-slate-50 text-[10px] font-bold text-slate-400">
              <span>No Image</span>
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="min-w-0 flex-1 flex flex-col justify-between">
          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-[#2874F0] transition">
            {title}
          </h3>

          <div className="mt-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-2xl font-black tracking-tight text-ink">
                Rs {Math.round(currentPrice).toLocaleString('en-IN')}
              </span>
              {previousPrice ? (
                <span
                  className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-bold ${
                    delta <= 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {delta <= 0 ? '▼' : '▲'} {Math.abs(deltaPct).toFixed(1)}%
                </span>
              ) : null}
            </div>

            {previousPrice && delta !== 0 ? (
              <p className="mt-1 text-[11px] font-semibold text-slate-500">
                {delta < 0
                  ? `Dropped Rs ${Math.abs(Math.round(delta)).toLocaleString('en-IN')} since last check`
                  : `Up Rs ${Math.round(delta).toLocaleString('en-IN')} since last check`}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">
                Tracking history active
              </p>
            )}

            <div className="mt-2.5">
              <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold ${aiPrediction.bgClass} ${aiPrediction.colorClass} border ${aiPrediction.borderClass}`}>
                🤖 {aiPrediction.badgeLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
        <span>Click to inspect price history & alert targets</span>
        <span className="text-ink font-bold group-hover:translate-x-1 transition">View Details →</span>
      </div>
    </Link>
  );
}
