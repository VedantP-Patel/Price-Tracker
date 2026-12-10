'use client';

import { ExternalLink, Store } from 'lucide-react';

interface StoreComparisonMatrixProps {
  currentDomain: string;
  currentPrice: number;
  productUrl: string;
  productTitle: string;
}

export function StoreComparisonMatrix({
  currentDomain,
  currentPrice,
  productUrl,
  productTitle,
}: StoreComparisonMatrixProps) {
  const cleanQuery = productTitle.slice(0, 50);

  const stores = [
    {
      name: 'Amazon India',
      domain: 'amazon.in',
      isCurrent: currentDomain.includes('amazon'),
      url: currentDomain.includes('amazon')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=amazon.in`
        : `/api/go?q=${encodeURIComponent(cleanQuery)}&store=amazon.in`,
    },
    {
      name: 'Flipkart',
      domain: 'flipkart.com',
      isCurrent: currentDomain.includes('flipkart'),
      url: currentDomain.includes('flipkart')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=flipkart.com`
        : `/api/go?q=${encodeURIComponent(cleanQuery)}&store=flipkart.com`,
    },
    {
      name: 'Croma',
      domain: 'croma.com',
      isCurrent: currentDomain.includes('croma'),
      url: currentDomain.includes('croma')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=croma.com`
        : `/api/go?q=${encodeURIComponent(cleanQuery)}&store=croma.com`,
    },
    {
      name: 'Reliance Digital',
      domain: 'reliancedigital.in',
      isCurrent: currentDomain.includes('reliancedigital'),
      url: currentDomain.includes('reliancedigital')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=reliancedigital.in`
        : `/api/go?q=${encodeURIComponent(cleanQuery)}&store=reliancedigital.in`,
    },
  ];

  return (
    <div className="surface-card p-6">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Cross-Store Lookup
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Tracked price is live for your selected URL. Other storefronts open direct live search queries.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="px-3 py-2.5">Store</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Price</th>
              <th className="px-3 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {stores.map((store) => (
              <tr key={store.domain} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="px-3 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  <span className="inline-flex items-center gap-2">
                    <Store className="h-3.5 w-3.5 text-slate-400" />
                    {store.name}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      store.isCurrent
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {store.isCurrent ? 'Tracked source' : 'Live search'}
                  </span>
                </td>
                <td className="tabular-nums px-3 py-3 font-bold text-slate-900 dark:text-slate-100">
                  {store.isCurrent && currentPrice > 0
                    ? `₹${currentPrice.toLocaleString('en-IN')}`
                    : '—'}
                </td>
                <td className="px-3 py-3 text-right">
                  <a
                    href={store.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {store.isCurrent ? 'Open listing' : 'Search'}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
