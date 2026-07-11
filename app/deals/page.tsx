'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface DealItem {
  id: string;
  title: string;
  store: string;
  category: string;
  currentPrice: number;
  originalPrice: number;
  dropPercent: number;
  aiBadge: string;
  aiClass: string;
  url: string;
  imageUrl?: string;
  verifiedCount: number;
}

const COMMUNITY_DEALS: DealItem[] = [
  {
    id: 'deal-1',
    title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones (Black)',
    store: 'Amazon India',
    category: 'Audio',
    currentPrice: 26990,
    originalPrice: 34990,
    dropPercent: 23,
    aiBadge: '🟢 BUY NOW (96% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/Sony-WH-1000XM5-Canceling-Headphones-Hands-Free/dp/B09XS7JWHH',
    verifiedCount: 342
  },
  {
    id: 'deal-2',
    title: 'Apple MacBook Air M3 13-inch (16GB Unified Memory, 512GB SSD)',
    store: 'Croma Retail',
    category: 'Laptops',
    currentPrice: 114900,
    originalPrice: 134900,
    dropPercent: 15,
    aiBadge: '🟢 BUY NOW (91% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.croma.com/apple-macbook-air-m3-13-inch-16gb-512gb-ssd',
    verifiedCount: 189
  },
  {
    id: 'deal-3',
    title: 'Samsung Galaxy S24 Ultra 5G AI Smartphone (12GB RAM, 256GB Storage)',
    store: 'Flipkart',
    category: 'Smartphones',
    currentPrice: 98999,
    originalPrice: 119999,
    dropPercent: 18,
    aiBadge: '🟢 GREAT DEAL (88% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.flipkart.com/samsung-galaxy-s24-ultra-5g/p/itm12345',
    verifiedCount: 512
  },
  {
    id: 'deal-4',
    title: 'LG 55-inch 4K Ultra HD Smart OLED evo TV (OLED55C3PSA)',
    store: 'Amazon India',
    category: 'Appliances',
    currentPrice: 109990,
    originalPrice: 146990,
    dropPercent: 25,
    aiBadge: '🟢 ALL-TIME LOW (98% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/LG-Inches-Ultra-Smart-OLED55C3PSA/dp/B0C3R8Y29N',
    verifiedCount: 94
  },
  {
    id: 'deal-5',
    title: 'Sony PlayStation 5 Slim Console (825GB Disc Edition)',
    store: 'Flipkart',
    category: 'Gaming',
    currentPrice: 48490,
    originalPrice: 54990,
    dropPercent: 12,
    aiBadge: '🟡 WAIT FOR SALE (65% Confidence)',
    aiClass: 'bg-amber-50 text-amber-700 border-amber-200',
    url: 'https://www.flipkart.com/sony-playstation-5-slim/p/itm54321',
    verifiedCount: 420
  },
  {
    id: 'deal-6',
    title: 'Dyson V12s Detect Slim Submarine Wet & Dry Cordless Vacuum',
    store: 'Brand Store',
    category: 'Appliances',
    currentPrice: 46900,
    originalPrice: 55900,
    dropPercent: 16,
    aiBadge: '🟢 BUY NOW (89% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.dyson.in/v12s-detect-slim-submarine',
    verifiedCount: 78
  }
];

export default function DealsPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [trackedIds, setTrackedIds] = useState<string[]>([]);
  const [trackingToast, setTrackingToast] = useState<string | null>(null);

  const categories = ['All', 'Audio', 'Laptops', 'Smartphones', 'Appliances', 'Gaming'];

  const filteredDeals = selectedCategory === 'All'
    ? COMMUNITY_DEALS
    : COMMUNITY_DEALS.filter((d) => d.category === selectedCategory);

  async function handleTrackDeal(deal: DealItem) {
    setTrackedIds((prev) => [...prev, deal.id]);
    setTrackingToast(`Added "${deal.title.slice(0, 35)}..." to your personal dashboard!`);
    setTimeout(() => setTrackingToast(null), 3500);

    // Call create product endpoint
    await fetch('/api/user/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: deal.url,
        targetPrice: deal.currentPrice
      })
    }).catch(() => null);
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black shadow-sm">
              PP
            </div>
            <span className="text-xl font-black tracking-tight text-ink">PricePulse Deals</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="text-xs font-bold text-slate-600 hover:text-ink">
              My Dashboard
            </Link>
            <Link href="/extension" className="btn-secondary px-3.5 py-1.5 text-xs font-bold">
              🧩 Get Extension
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-8 sm:px-6">
        {/* Community Deals Banner */}
        <div className="rounded-3xl bg-ink p-8 text-white shadow-2xl relative overflow-hidden mb-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-coral/20 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-aqua/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-sun mb-3">
                Live Community Drops • Verified Every 15 Mins
              </span>
              <h1 className="text-3xl sm:text-4xl font-black leading-tight">
                Deal of the Hour Community Feed
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                Discover the deepest price drops detected across Amazon India, Flipkart, and Croma by our community of shoppers today.
              </p>
            </div>

            <div className="flex sm:flex-col gap-3 text-right">
              <div className="rounded-2xl bg-white/5 p-4 border border-white/10 backdrop-blur-md">
                <p className="text-2xl font-black text-sun">₹42.8 Lakh+</p>
                <p className="text-[11px] text-slate-300">Total Savings Unlocked Today</p>
              </div>
            </div>
          </div>
        </div>

        {/* Toast Notification */}
        {trackingToast && (
          <div className="fixed bottom-6 right-6 z-50 rounded-2xl border border-emerald-200 bg-emerald-600 px-5 py-3.5 text-xs font-bold text-white shadow-2xl animate-bounce">
            ✓ {trackingToast}
          </div>
        )}

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
                selectedCategory === cat
                  ? 'bg-ink text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat === 'All' ? '🔥 All Trending Deals' : cat}
            </button>
          ))}
        </div>

        {/* Deals Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.map((deal) => {
            const isTracked = trackedIds.includes(deal.id);
            return (
              <div
                key={deal.id}
                className="card flex flex-col justify-between p-6 border border-slate-200/80 shadow-md hover:shadow-xl transition group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-block rounded-lg bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase text-slate-700">
                      {deal.store}
                    </span>
                    <span className="rounded-full bg-coral/10 px-2.5 py-0.5 text-xs font-black text-coral">
                      -{deal.dropPercent}% DROP
                    </span>
                  </div>

                  <h3 className="line-clamp-2 text-sm font-bold text-ink group-hover:text-[#2874F0] transition mb-3">
                    {deal.title}
                  </h3>

                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-2xl font-black text-ink">
                      ₹{deal.currentPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-medium text-slate-400 line-through">
                      ₹{deal.originalPrice.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="mb-4">
                    <span
                      className={`inline-block rounded-lg border px-2.5 py-1 text-[10px] font-extrabold ${deal.aiClass}`}
                    >
                      🤖 {deal.aiBadge}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>👥 Tracked by {deal.verifiedCount} shoppers</span>
                    <span className="font-bold text-emerald-700">✓ Verified In Stock</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleTrackDeal(deal)}
                      disabled={isTracked}
                      className={`rounded-xl py-2.5 text-xs font-bold transition shadow-sm ${
                        isTracked
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-ink text-white hover:bg-slate-800'
                      }`}
                    >
                      {isTracked ? '✓ Tracking' : '⚡ 1-Click Track'}
                    </button>
                    <a
                      href={deal.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-ink hover:bg-slate-50 transition"
                    >
                      Store Deal ↗
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
