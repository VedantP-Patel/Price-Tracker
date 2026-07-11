import dayjs from 'dayjs';
import Link from 'next/link';

type ProductCardProps = {
  trackingId: string;
  title: string;
  domain: string;
  currentPrice: number;
  previousPrice?: number;
  imageUrl?: string | null;
  checkedAt?: string | null;
};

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

  return (
    <Link href={`/products/${trackingId}`} className="card block overflow-hidden p-4 transition hover:translate-y-[-2px]">
      <div className="flex gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt={title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">No image</div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm uppercase tracking-wide text-aqua">{domain}</p>
          <h3 className="line-clamp-2 font-semibold text-ink">{title}</h3>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold">Rs {Math.round(currentPrice)}</span>
            {previousPrice ? (
              <span className={`text-sm font-semibold ${delta <= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {delta <= 0 ? '▼' : '▲'} {Math.abs(deltaPct).toFixed(1)}%
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Last checked: {checkedAt ? dayjs(checkedAt).format('DD MMM, HH:mm') : 'Never'}
          </p>
        </div>
      </div>
    </Link>
  );
}
