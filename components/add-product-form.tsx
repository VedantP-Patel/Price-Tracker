'use client';

import { FormEvent, useState } from 'react';

export function AddProductForm({ onCreated }: { onCreated: () => void }) {
  const [url, setUrl] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [targetDropPercent, setTargetDropPercent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const response = await fetch('/api/user/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        targetPrice: targetPrice ? Number(targetPrice) : undefined,
        targetDropPercent: targetDropPercent ? Number(targetDropPercent) : undefined
      })
    });

    setLoading(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: 'Failed to add product' }));
      setError(body.error || 'Failed to add product');
      return;
    }

    setUrl('');
    setTargetPrice('');
    setTargetDropPercent('');
    onCreated();
  }

  return (
    <form onSubmit={onSubmit} className="card mb-6 space-y-4 p-4">
      <h2 className="text-lg font-bold">Add Product</h2>
      <div className="grid gap-3 md:grid-cols-3">
        <input
          className="input md:col-span-2"
          type="url"
          required
          placeholder="Paste Amazon / Flipkart / Croma / Brand URL"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <input
          className="input"
          type="number"
          min="1"
          placeholder="Target price"
          value={targetPrice}
          onChange={(e) => setTargetPrice(e.target.value)}
        />
        <input
          className="input"
          type="number"
          min="1"
          max="100"
          placeholder="Drop %"
          value={targetDropPercent}
          onChange={(e) => setTargetDropPercent(e.target.value)}
        />
      </div>

      {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}

      <button className="btn-primary" disabled={loading}>
        {loading ? 'Adding...' : 'Track Product'}
      </button>
    </form>
  );
}
