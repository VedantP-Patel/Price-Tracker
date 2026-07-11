'use client';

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
  productTitle
}: StoreComparisonMatrixProps) {
  const stores = [
    {
      name: 'Amazon India',
      domain: 'amazon.in',
      logo: '🛒',
      value: currentDomain.includes('amazon') ? `Tracked at ₹${currentPrice.toLocaleString('en-IN')}` : 'Open live search',
      badge: 'Amazon live listing',
      url: currentDomain.includes('amazon')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=amazon.in`
        : `/api/go?q=${encodeURIComponent(productTitle.slice(0, 45))}&store=amazon.in`
    },
    {
      name: 'Flipkart',
      domain: 'flipkart.com',
      logo: '⚡',
      value: currentDomain.includes('flipkart') ? `Tracked at ₹${currentPrice.toLocaleString('en-IN')}` : 'Open live search',
      badge: 'Flipkart live listing',
      url: currentDomain.includes('flipkart')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=flipkart.com`
        : `/api/go?q=${encodeURIComponent(productTitle.slice(0, 45))}&store=flipkart.com`
    },
    {
      name: 'Croma Retail',
      domain: 'croma.com',
      logo: '🏬',
      value: currentDomain.includes('croma') ? `Tracked at ₹${currentPrice.toLocaleString('en-IN')}` : 'Open live search',
      badge: 'Croma live listing',
      url: currentDomain.includes('croma')
        ? `/api/go?url=${encodeURIComponent(productUrl)}&store=croma.com`
        : `https://www.croma.com/search/?q=${encodeURIComponent(productTitle.slice(0, 40))}`
    },
    {
      name: 'Reliance Digital',
      domain: 'reliancedigital.in',
      logo: '📱',
      value: 'Open live search',
      badge: 'Store search only',
      url: `https://www.reliancedigital.in/search?q=${encodeURIComponent(productTitle.slice(0, 40))}`
    }
  ];

  return (
    <div className="space-y-6">
      <div className="card p-6 border border-slate-200/80 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-black text-ink">Live Store Links</h3>
            <p className="text-xs text-slate-500">
              The tracked product price is live; alternative stores open search/listing pages instead of estimated prices.
            </p>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 w-fit">
            Live lookup active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-3">Store</th>
                <th className="py-2.5 px-3">Listing Status</th>
                <th className="py-2.5 px-3">Price</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stores.map((store) => {
                const isCurrent = currentDomain.includes(store.domain);
                return (
                  <tr
                    key={store.name}
                    className={`hover:bg-slate-50/80 transition ${isCurrent ? 'bg-slate-50/60 font-semibold' : ''}`}
                  >
                    <td className="py-3 px-3 flex items-center gap-2">
                      <span className="text-base">{store.logo}</span>
                      <div>
                        <p className="font-bold text-ink">{store.name}</p>
                        {isCurrent && (
                          <span className="text-[10px] text-coral font-bold uppercase tracking-wider">
                            Current tracked store
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                        ✓ {store.badge}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-sm font-black text-ink">{store.value}</td>
                    <td className="py-3 px-3 text-right">
                      <a
                        href={store.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition shadow-sm ${
                          isCurrent
                            ? 'bg-ink text-white hover:bg-slate-800'
                            : 'border border-slate-200 bg-white text-ink hover:bg-slate-100'
                        }`}
                      >
                        {isCurrent ? 'Open Current Listing ↗' : 'Search Live ↗'}
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
