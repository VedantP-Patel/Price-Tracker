'use client';

import { useCallback, useEffect, useState } from 'react';
import { AddProductForm } from '@/components/add-product-form';
import { ProductCard } from '@/components/product-card';

type Row = {
  id: string;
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

  return (
    <>
      <AddProductForm onCreated={load} />

      {loading ? (
        <p className="text-slate-600">Loading products...</p>
      ) : items.length === 0 ? (
        <div className="card p-10 text-center">
          <h2 className="text-xl font-bold">No products tracked yet</h2>
          <p className="mt-2 text-slate-600">Add your first product URL to start monitoring price changes.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ProductCard
              key={item.id}
              trackingId={item.id}
              title={item.product.title}
              domain={item.product.domain}
              currentPrice={Number(item.product.currentPrice || 0)}
              previousPrice={item.product.priceHistory[0] ? Number(item.product.priceHistory[0].price) : undefined}
              imageUrl={item.product.imageUrl}
              checkedAt={item.product.lastCheckedAt}
            />
          ))}
        </div>
      )}
    </>
  );
}
