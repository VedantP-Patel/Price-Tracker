'use client';

import { FormEvent, useState } from 'react';

const SAMPLE_URLS = [
  {
    label: '🛒 Amazon: Apple iPhone 16 Pro (256GB)',
    url: 'https://www.amazon.in/Apple-iPhone-16-Pro-256GB/dp/B0DGJ9M8RQ',
    target: '109990',
    drop: '10'
  },
  {
    label: '⚡ Flipkart: Samsung Galaxy S24 Ultra 5G',
    url: 'https://www.flipkart.com/samsung-galaxy-s24-ultra-5g-titanium-gray-256-gb/p/itm123',
    target: '94999',
    drop: '15'
  },
  {
    label: '🏬 Croma: Sony WH-1000XM5 Wireless Headphones',
    url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headset/p/258123',
    target: '24990',
    drop: '12'
  },
  {
    label: '📱 Reliance Digital: LG 55-inch OLED 4K TV',
    url: 'https://www.reliancedigital.in/lg-55-inch-oled-4k-tv/p/493812',
    target: '104990',
    drop: '18'
  },
  {
    label: '👗 Myntra / Ajio: Nike Air Jordan 1 Low',
    url: 'https://www.myntra.com/nike-air-jordan-1-low-sneakers/p/984321',
    target: '8499',
    drop: '20'
  },
  {
    label: '💄 Nykaa / Tata CLiQ: Dyson Airwrap Multi-Styler',
    url: 'https://www.nykaa.com/dyson-airwrap-multi-styler/p/876543',
    target: '42990',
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
      return { name: 'Amazon India', icon: '🛒', color: 'bg-[#FF9900]/15 text-[#D97706] border-[#FF9900]/30' };
    }
    if (lower.includes('flipkart.')) {
      return { name: 'Flipkart', icon: '⚡', color: 'bg-[#2874F0]/15 text-[#1D4ED8] border-[#2874F0]/30' };
    }
    if (lower.includes('croma.')) {
      return { name: 'Croma Retail', icon: '🏬', color: 'bg-[#00B4A0]/15 text-[#008B7A] border-[#00B4A0]/30' };
    }
    if (lower.includes('reliancedigital.')) {
      return { name: 'Reliance Digital', icon: '📱', color: 'bg-red-100 text-red-700 border-red-300' };
    }
    if (lower.includes('myntra.') || lower.includes('ajio.')) {
      return { name: 'Fashion (Myntra/Ajio)', icon: '👗', color: 'bg-pink-100 text-pink-700 border-pink-300' };
    }
    if (lower.includes('tatacliq.') || lower.includes('nykaa.')) {
      return { name: 'Lifestyle (Tata CLiQ/Nykaa)', icon: '💄', color: 'bg-purple-100 text-purple-700 border-purple-300' };
    }
    if (lower.includes('blinkit.') || lower.includes('zepto.')) {
      return { name: 'Quick Commerce (Blinkit/Zepto)', icon: '⚡', color: 'bg-yellow-100 text-yellow-800 border-yellow-300' };
    }
    if (lower.includes('apple.') || lower.includes('samsung.') || lower.includes('dyson.')) {
      return { name: 'Official Brand Store', icon: '🏷️', color: 'bg-ink/10 text-ink border-ink/30' };
    }
    return { name: 'Supported Web Store', icon: '🌐', color: 'bg-slate-100 text-slate-700 border-slate-300' };
  }

  const detected = detectStore(url);

  function applySample(sample: (typeof SAMPLE_URLS)[0]) {
    setUrl(sample.url);
    setTargetPrice(sample.target);
    setTargetDropPercent(sample.drop);
    setError(null);
    setSuccess(null);
  }

  function autoFillSmartTarget() {
    if (!targetPrice) {
      setTargetPrice('49999');
    }
    if (!targetDropPercent) {
      setTargetDropPercent('12');
    }
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/user/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          targetPrice: targetPrice ? Number(targetPrice) : null,
          thresholdPercentDrop: targetDropPercent ? Number(targetDropPercent) : null
        })
      });

      const body = await response.json();
      if (!response.ok) {
        throw new Error(body.error || 'Unable to start tracking this URL');
      }

      setUrl('');
      setTargetPrice('');
      setTargetDropPercent('');
      setSuccess('✓ Automated 15-min tracking activated successfully! Fetching live price & AI prediction...');
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card p-6 md:p-8 border border-slate-200/80 shadow-lg relative overflow-hidden bg-white">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-ink text-white text-xs font-bold">
              +
            </span>
            <h2 className="text-xl font-black text-ink">Track New Product &amp; Set Price Alert</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Paste any link from 12+ supported Indian stores (Amazon, Flipkart, Croma, Reliance Digital, Myntra, Tata CLiQ, Nykaa &amp; more).
          </p>
        </div>

        {/* Detected Store Indicator */}
        {detected && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold shadow-sm ${detected.color}`}
          >
            <span>{detected.icon}</span>
            <span>{detected.name} Detected</span>
          </span>
        )}
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            Product URL <span className="text-coral">*</span>
          </label>
          <div className="mt-1 flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste URL (e.g. https://www.amazon.in/... or https://www.flipkart.com/...)"
              className="input flex-1 text-sm py-3"
            />
            {url && (
              <button
                type="button"
                onClick={autoFillSmartTarget}
                className="btn-secondary px-4 py-2.5 text-xs font-bold whitespace-nowrap"
              >
                ⚡ Smart Auto-Fill Targets
              </button>
            )}
          </div>
        </div>

        {/* Advanced Target Toggle */}
        <div>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-bold text-slate-600 hover:text-ink transition flex items-center gap-1.5"
          >
            <span>{isExpanded ? '▾' : '▸'} Configure Custom Price Drop Alerts (Optional)</span>
            {!isExpanded && (targetPrice || targetDropPercent) && (
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                Active Target
              </span>
            )}
          </button>

          {isExpanded && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 rounded-2xl bg-slate-50 p-4 border border-slate-200/80">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Target Price Threshold (Rs)
                </label>
                <input
                  type="number"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="Example: 49999"
                  className="input mt-1.5 bg-white text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Alert me immediately when live price drops to or below this amount.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Percentage Drop Threshold (%)
                </label>
                <input
                  type="number"
                  value={targetDropPercent}
                  onChange={(e) => setTargetDropPercent(e.target.value)}
                  placeholder="Example: 12"
                  className="input mt-1.5 bg-white text-sm"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Alert me when price drops by at least this percentage.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Sample URLs Pill Bar */}
        <div className="space-y-2 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Or try 1-Click Auto-Fill Store Deals:
          </span>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_URLS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => applySample(item)}
                className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-ink hover:bg-white transition shadow-sm"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center gap-4 pt-2">
          <button
            type="submit"
            disabled={loading || !url}
            className="btn-primary px-8 py-3 text-sm font-bold shadow-md disabled:opacity-50"
          >
            {loading ? 'Automating Price Check...' : '+ Start 15-Minute Price Tracking'}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-700">
            ⚠️ {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800">
            {success}
          </div>
        )}
      </form>
    </div>
  );
}
