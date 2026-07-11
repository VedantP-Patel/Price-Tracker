'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PriceChart } from '@/components/price-chart';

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

  const points = useMemo(
    () =>
      detail.product.priceHistory.map((row) => ({
        date: row.scrapedAt,
        price: Number(row.price)
      })),
    [detail.product.priceHistory]
  );

  async function save() {
    setSaving(true);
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
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-aqua">{detail.product.domain}</p>
            <h1 className="text-2xl font-black text-ink">{detail.product.title}</h1>
            <p className="mt-2 text-3xl font-black">Rs {Math.round(Number(detail.product.currentPrice || 0))}</p>
          </div>
          <a href={detail.product.url} target="_blank" rel="noreferrer" className="btn-secondary inline-block text-center">
            Open store page
          </a>
        </div>
      </section>

      <PriceChart points={points} />

      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">Alert Settings</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">Target price (Rs)</label>
            <input
              className="input"
              title="Target price"
              placeholder="Example: 49999"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">Drop threshold (%)</label>
            <input
              className="input"
              title="Drop threshold percentage"
              placeholder="Example: 10"
              value={thresholdPercentDrop}
              onChange={(e) => setThresholdPercentDrop(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={notifyEmail} onChange={(e) => setNotifyEmail(e.target.checked)} /> Email alerts
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={notifyPush} onChange={(e) => setNotifyPush(e.target.checked)} /> Push alerts
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} /> Tracking active
          </label>
        </div>

        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save settings'}
        </button>
      </section>
    </div>
  );
}
