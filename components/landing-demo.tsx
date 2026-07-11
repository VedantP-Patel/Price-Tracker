'use client';

import { useState } from 'react';
import Link from 'next/link';

type DemoProduct = {
  id: string;
  name: string;
  store: string;
  domain: string;
  url: string;
  mrp: number;
  currentPrice: number;
  lowestPrice: number;
  highestPrice: number;
  storeColor: string;
  badgeBg: string;
  history: { day: string; price: number }[];
};

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: 'apple-iphone-16-pro',
    name: 'Apple iPhone 16 Pro (Natural Titanium, 256 GB)',
    store: 'Amazon India',
    domain: 'amazon.in',
    url: 'https://www.amazon.in/Apple-iPhone-16-Pro-256GB/dp/B0DGJ9M8RQ',
    mrp: 119900,
    currentPrice: 108490,
    lowestPrice: 106990,
    highestPrice: 119900,
    storeColor: 'text-[#FF9900]',
    badgeBg: 'bg-[#FF9900]/10 border-[#FF9900]/30 text-[#D97706]',
    history: [
      { day: '1 Jun', price: 119900 },
      { day: '8 Jun', price: 119900 },
      { day: '15 Jun', price: 114990 },
      { day: '22 Jun', price: 112490 },
      { day: '29 Jun', price: 106990 },
      { day: '6 Jul', price: 108490 }
    ]
  },
  {
    id: 'sony-xm5',
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones',
    store: 'Croma',
    domain: 'croma.com',
    url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headset/p/258123',
    mrp: 34990,
    currentPrice: 26990,
    lowestPrice: 25490,
    highestPrice: 34990,
    storeColor: 'text-[#00B4A0]',
    badgeBg: 'bg-[#00B4A0]/10 border-[#00B4A0]/30 text-[#008B7A]',
    history: [
      { day: '1 Jun', price: 34990 },
      { day: '8 Jun', price: 32990 },
      { day: '15 Jun', price: 29990 },
      { day: '22 Jun', price: 28490 },
      { day: '29 Jun', price: 25490 },
      { day: '6 Jul', price: 26990 }
    ]
  },
  {
    id: 'samsung-s24-ultra',
    name: 'Samsung Galaxy S24 Ultra 5G (Titanium Gray, 512 GB)',
    store: 'Flipkart',
    domain: 'flipkart.com',
    url: 'https://www.flipkart.com/samsung-galaxy-s24-ultra-5g-titanium-gray-512-gb/p/itm123',
    mrp: 139999,
    currentPrice: 118990,
    lowestPrice: 114990,
    highestPrice: 139999,
    storeColor: 'text-[#2874F0]',
    badgeBg: 'bg-[#2874F0]/10 border-[#2874F0]/30 text-[#1D4ED8]',
    history: [
      { day: '1 Jun', price: 139999 },
      { day: '8 Jun', price: 134999 },
      { day: '15 Jun', price: 129990 },
      { day: '22 Jun', price: 121990 },
      { day: '29 Jun', price: 114990 },
      { day: '6 Jul', price: 118990 }
    ]
  },
  {
    id: 'macbook-air-m3',
    name: 'Apple MacBook Air 15-inch M3 Chip (16GB RAM, 512GB SSD)',
    store: 'Official Brand Store',
    domain: 'apple.com',
    url: 'https://www.apple.com/in/shop/buy-mac/macbook-air/15-inch-m3',
    mrp: 154900,
    currentPrice: 139410,
    lowestPrice: 138000,
    highestPrice: 154900,
    storeColor: 'text-ink',
    badgeBg: 'bg-ink/10 border-ink/30 text-ink',
    history: [
      { day: '1 Jun', price: 154900 },
      { day: '8 Jun', price: 154900 },
      { day: '15 Jun', price: 147900 },
      { day: '22 Jun', price: 142900 },
      { day: '29 Jun', price: 138000 },
      { day: '6 Jul', price: 139410 }
    ]
  }
];

export function LandingDemo() {
  const [selectedProduct, setSelectedProduct] = useState<DemoProduct>(DEMO_PRODUCTS[0]);
  const [targetPrice, setTargetPrice] = useState<number>(110000);
  const [customUrl, setCustomUrl] = useState<string>('');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const dropAmount = selectedProduct.mrp - selectedProduct.currentPrice;
  const dropPercent = ((dropAmount / selectedProduct.mrp) * 100).toFixed(1);
  const willAlertTrigger = selectedProduct.currentPrice <= targetPrice;

  function handleSelectProduct(product: DemoProduct) {
    setSelectedProduct(product);
    setTargetPrice(Math.round(product.currentPrice * 1.02));
  }

  function handleSimulateScrape(e: React.FormEvent) {
    e.preventDefault();
    if (!customUrl.trim()) return;
    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
      // Pick appropriate product based on URL domain
      const lower = customUrl.toLowerCase();
      if (lower.includes('flipkart')) {
        handleSelectProduct(DEMO_PRODUCTS[2]);
      } else if (lower.includes('croma')) {
        handleSelectProduct(DEMO_PRODUCTS[1]);
      } else if (lower.includes('apple')) {
        handleSelectProduct(DEMO_PRODUCTS[3]);
      } else {
        handleSelectProduct(DEMO_PRODUCTS[0]);
      }
    }, 500);
  }

  return (
    <section id="demo" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="text-center mb-10">
        <span className="rounded-full bg-sun/30 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-ink">
          Live Interactive Demo
        </span>
        <h2 className="mt-3 text-3xl font-black text-ink md:text-5xl">
          Test Automated Price Tracking Live
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
          Select a popular product below or test entering a URL to see how PricePulse parses prices, records price drop history, and triggers instant alerts.
        </p>
      </div>

      {/* Preset Product Pills */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2.5">
        {DEMO_PRODUCTS.map((item) => {
          const active = selectedProduct.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectProduct(item)}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${
                active
                  ? 'border-ink bg-ink text-white shadow-md scale-105'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {item.store}: {item.name.split('(')[0].trim()}
            </button>
          );
        })}
      </div>

      {/* Interactive URL Tester Input */}
      <form onSubmit={handleSimulateScrape} className="mx-auto mb-8 max-w-2xl">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="url"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="Or paste an Amazon / Flipkart / Croma product URL to test..."
            className="input flex-1 bg-white/90 text-sm"
          />
          <button
            type="submit"
            disabled={isSimulating}
            className="btn-primary shrink-0 px-5 py-2.5 text-sm"
          >
            {isSimulating ? 'Scraping Page...' : 'Test Scrape'}
          </button>
        </div>
      </form>

      {/* Interactive Demo Card */}
      <div className="card overflow-hidden border border-slate-200/80 bg-white/95 shadow-xl">
        <div className="grid gap-8 p-6 md:grid-cols-12 md:p-8">
          {/* Left Column: Product Details & Metrics */}
          <div className="md:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${selectedProduct.badgeBg}`}>
                  {selectedProduct.store}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  Domain: <code className="font-mono text-ink">{selectedProduct.domain}</code>
                </span>
              </div>

              <h3 className="mt-3 text-2xl font-black text-ink leading-snug">
                {selectedProduct.name}
              </h3>

              <div className="mt-4 flex flex-wrap items-baseline gap-4">
                <span className="text-4xl font-black text-ink">
                  Rs {selectedProduct.currentPrice.toLocaleString('en-IN')}
                </span>
                <span className="text-lg font-semibold text-slate-400 line-through">
                  Rs {selectedProduct.mrp.toLocaleString('en-IN')}
                </span>
                <span className="rounded-xl bg-emerald-100 px-2.5 py-1 text-sm font-black text-emerald-800">
                  ▼ {dropPercent}% OFF (Save Rs {dropAmount.toLocaleString('en-IN')})
                </span>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-slate-50/90 p-4 border border-slate-200/60">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Lowest Recorded</p>
                <p className="mt-1 text-base font-extrabold text-emerald-700">
                  Rs {selectedProduct.lowestPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Highest Recorded</p>
                <p className="mt-1 text-base font-extrabold text-slate-700">
                  Rs {selectedProduct.highestPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Check Cadence</p>
                <p className="mt-1 text-base font-extrabold text-ink">Every 15 mins</p>
              </div>
            </div>

            {/* Alert Simulator */}
            <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Simulate Price Drop Trigger
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  willAlertTrigger
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {willAlertTrigger ? '✓ Alert Would Trigger!' : 'Waiting for target price'}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <span className="text-xs font-semibold text-slate-500">Target:</span>
                <input
                  type="range"
                  min={selectedProduct.lowestPrice - 5000}
                  max={selectedProduct.mrp}
                  step={500}
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(Number(e.target.value))}
                  className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-300 accent-ink"
                />
                <span className="min-w-24 font-mono text-sm font-extrabold text-ink">
                  Rs {targetPrice.toLocaleString('en-IN')}
                </span>
              </div>

              <p className="mt-2 text-xs text-slate-500">
                {willAlertTrigger
                  ? `Success! Current price (Rs ${selectedProduct.currentPrice.toLocaleString('en-IN')}) is ≤ your target threshold. Email & Push notifications sent immediately.`
                  : `Move the slider above or below Rs ${selectedProduct.currentPrice.toLocaleString('en-IN')} to test instant notification threshold triggers.`}
              </p>
            </div>
          </div>

          {/* Right Column: Mini Chart Visualization */}
          <div className="md:col-span-5 flex flex-col justify-between rounded-2xl bg-slate-900 p-6 text-white">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  30-Day Scrape Trend
                </span>
                <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  AUTOMATED PARSER
                </span>
              </div>
              <h4 className="mt-1 text-sm font-semibold text-slate-300">
                Historic Price Changes
              </h4>
            </div>

            {/* Custom SVG Sparkline Chart */}
            <div className="my-6">
              <div className="flex items-end justify-between gap-2 h-36 pt-4">
                {selectedProduct.history.map((point, index) => {
                  const min = selectedProduct.lowestPrice * 0.98;
                  const max = selectedProduct.mrp * 1.02;
                  const heightPercent = Math.max(15, Math.min(100, ((point.price - min) / (max - min)) * 100));
                  const isLowest = point.price === selectedProduct.lowestPrice;
                  return (
                    <div key={index} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="group relative w-full flex flex-col items-center">
                        <span className="mb-1 text-[10px] font-bold text-slate-300 opacity-80 group-hover:opacity-100">
                          ₹{(point.price / 1000).toFixed(0)}k
                        </span>
                        <div
                          style={{ height: `${heightPercent}px` }}
                          className={`w-full rounded-t-md transition-all ${
                            isLowest
                              ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.5)]'
                              : 'bg-sun/80 group-hover:bg-sun'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {point.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-800 pt-4">
              <Link
                href="/signup"
                className="btn-primary block w-full bg-white py-2.5 text-center text-sm font-bold text-ink hover:bg-slate-100"
              >
                Track Your Own Products Free →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
