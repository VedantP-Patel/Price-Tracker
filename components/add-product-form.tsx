'use client';

import { FormEvent, useState } from 'react';

const SAMPLE_URLS = [
  {
    label: 'Amazon: iPhone 16 Pro',
    url: 'https://www.amazon.in/Apple-iPhone-16-Pro-256GB/dp/B0DGJ9M8RQ',
    target: '105000',
    drop: '10'
  },
  {
    label: 'Flipkart: Galaxy S24 Ultra',
    url: 'https://www.flipkart.com/samsung-galaxy-s24-ultra-5g-titanium-gray-512-gb/p/itm123',
    target: '115000',
    drop: '12'
  },
  {
    label: 'Croma: Sony WH-1000XM5',
    url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headset/p/258123',
    target: '24990',
    drop: '15'
  }
];

export function AddProductForm({ onCreated }: { onCreated: () => void }) {
  const [url, setUrl] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [targetDropPercent, setTargetDropPercent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  // Auto-detect store domain from URL input
  function detectStore(inputUrl: string) {
    if (!inputUrl) return null;
    const lower = inputUrl.toLowerCase();
    if (lower.includes('amazon.')) {
      return { name: 'Amazon India', color: 'bg-[#FF9900]/15 text-[#D97706] border-[#FF9900]/30' };
    }
    if (lower.includes('flipkart.')) {
      return { name: 'Flipkart', color: 'bg-[#2874F0]/15 text-[#1D4ED8] border-[#2874F0]/30' };
    }
    if (lower.includes('croma.')) {
      return { name: 'Croma', color: 'bg-[#00B4A0]/15 text-[#008B7A] border-[#00B4A0]/30' };
    }
    if (lower.includes('apple.') || lower.includes('samsung.') || lower.includes('nike.')) {
      return { name: 'Official Brand Store', color: 'bg-ink/10 text-ink border-ink/30' };
    }
    return { name: 'Supported URL', color: 'bg-slate-100 text-slate-700 border-slate-300' };
  }

  const detected = detectStore(url);

  function applySample(sample: (typeof SAMPLE_URLS)[0]) {
    setUrl(sample.url);
    setTargetPrice(sample.target);
    setTargetDropPercent(sample.drop);
    setError(null);
    setSuccess(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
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

    setSuccess('Product added & scraper worker dispatched successfully!');
    setUrl('');
    setTargetPrice('');
    setTargetDropPercent('');
    onCreated();
  }

  return (
    <div className="card mb-8 overflow-hidden border border-slate-200/80 bg-white/95 shadow-md">
      <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-white px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-ink">Track New Product</h2>
            <p className="text-xs text-slate-500">
              Paste a URL from Amazon India, Flipkart, Croma, or brand stores to monitor automatic price drops.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-bold text-slate-600 underline hover:text-ink"
          >
            {isExpanded ? 'Hide Quick Samples' : '⚡ Quick Sample URLs'}
          </button>
        </div>

        {/* Quick Sample URLs section */}
        {isExpanded && (
          <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-200/60">
            <span className="text-[11px] font-bold uppercase text-slate-400 self-center">Fill Sample:</span>
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => applySample(sample)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-ink hover:bg-slate-50"
              >
                + {sample.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="p-6 space-y-4">
        <div className="grid gap-4 md:grid-cols-12">
          {/* URL Input with detected store badge */}
          <div className="md:col-span-6 space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Product URL <span className="text-coral">*</span>
              </label>
              {detected && (
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${detected.color}`}>
                  ✓ {detected.name}
                </span>
              )}
            </div>
            <input
              className="input text-sm"
              type="url"
              required
              placeholder="https://www.amazon.in/... or https://www.flipkart.com/..."
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError(null);
                setSuccess(null);
              }}
            />
          </div>

          {/* Target Price */}
          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Target Price (Rs) <span className="text-slate-400 font-normal">Optional</span>
            </label>
            <input
              className="input text-sm"
              type="number"
              min="1"
              placeholder="e.g. 45000"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
            />
          </div>

          {/* Drop % */}
          <div className="md:col-span-3 space-y-1">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Drop Alert (%) <span className="text-slate-400 font-normal">Optional</span>
            </label>
            <input
              className="input text-sm"
              type="number"
              min="1"
              max="99"
              placeholder="e.g. 10%"
              value={targetDropPercent}
              onChange={(e) => setTargetDropPercent(e.target.value)}
            />
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">
            ⚠ {error}
          </div>
        ) : null}

        {success ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">
            ✓ {success}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            Background scrapers parse product title, MRP & historical lows automatically.
          </div>
          <button
            type="submit"
            className="btn-primary px-6 py-2.5 text-sm font-bold shadow-sm"
            disabled={loading || !url.trim()}
          >
            {loading ? 'Adding & Scraping...' : '+ Track Product Price'}
          </button>
        </div>
      </form>
    </div>
  );
}
