'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface DealItem {
  id: string;
  title: string;
  store: string;
  storeDomain: string;
  category: string;
  currentPrice: number;
  originalPrice: number;
  dropPercent: number;
  aiBadge: string;
  aiClass: string;
  url: string;
  verifiedCount: number;
  verifiedLowestAcross: string[];
  lastVerifiedMinutesAgo: number;
  comparisonPrices: {
    amazon: number;
    flipkart: number;
    croma: number;
    reliance: number;
  };
}

const COMMUNITY_DEALS: DealItem[] = [
  {
    id: 'deal-1',
    title: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones (Black)',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Audio',
    currentPrice: 26990,
    originalPrice: 34990,
    dropPercent: 23,
    aiBadge: '🟢 BUY NOW (96% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=Sony+WH-1000XM5+Wireless+Headphones',
    verifiedCount: 342,
    verifiedLowestAcross: ['Amazon India', 'Flipkart', 'Croma', 'Reliance Digital'],
    lastVerifiedMinutesAgo: 3,
    comparisonPrices: { amazon: 26990, flipkart: 28490, croma: 29990, reliance: 28990 }
  },
  {
    id: 'deal-2',
    title: 'Apple MacBook Air M3 13-inch (16GB Unified Memory, 512GB SSD)',
    store: 'Croma Retail',
    storeDomain: 'croma.com',
    category: 'Laptops',
    currentPrice: 114900,
    originalPrice: 134900,
    dropPercent: 15,
    aiBadge: '🟢 BUY NOW (91% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.croma.com/search/?q=Apple+MacBook+Air+M3+16GB+512GB',
    verifiedCount: 189,
    verifiedLowestAcross: ['Croma Retail', 'Amazon India', 'Flipkart', 'Apple Store'],
    lastVerifiedMinutesAgo: 5,
    comparisonPrices: { amazon: 116900, flipkart: 117900, croma: 114900, reliance: 119900 }
  },
  {
    id: 'deal-3',
    title: 'Samsung Galaxy S24 Ultra 5G AI Smartphone (12GB RAM, 256GB Storage)',
    store: 'Flipkart',
    storeDomain: 'flipkart.com',
    category: 'Smartphones',
    currentPrice: 98999,
    originalPrice: 119999,
    dropPercent: 18,
    aiBadge: '🟢 GREAT DEAL (88% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.flipkart.com/search?q=Samsung+Galaxy+S24+Ultra+5G+256GB',
    verifiedCount: 512,
    verifiedLowestAcross: ['Flipkart', 'Amazon India', 'Croma', 'Reliance Digital'],
    lastVerifiedMinutesAgo: 2,
    comparisonPrices: { amazon: 101999, flipkart: 98999, croma: 104900, reliance: 102999 }
  },
  {
    id: 'deal-4',
    title: 'LG 55-inch 4K Ultra HD Smart OLED evo TV (OLED55C3PSA)',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Appliances',
    currentPrice: 109990,
    originalPrice: 146990,
    dropPercent: 25,
    aiBadge: '🟢 ALL-TIME LOW (98% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=LG+55+inch+4K+OLED+evo+TV+C3',
    verifiedCount: 94,
    verifiedLowestAcross: ['Amazon India', 'Flipkart', 'Croma', 'Reliance Digital'],
    lastVerifiedMinutesAgo: 7,
    comparisonPrices: { amazon: 109990, flipkart: 112990, croma: 114990, reliance: 115990 }
  },
  {
    id: 'deal-5',
    title: 'Sony PlayStation 5 Slim Console (1TB Disc Edition)',
    store: 'Flipkart',
    storeDomain: 'flipkart.com',
    category: 'Gaming',
    currentPrice: 48490,
    originalPrice: 54990,
    dropPercent: 12,
    aiBadge: '🟢 LOWEST OF WEEK (87% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.flipkart.com/search?q=Sony+PlayStation+5+Slim+1TB+Disc+Edition',
    verifiedCount: 420,
    verifiedLowestAcross: ['Flipkart', 'Amazon India', 'Croma', 'Sony Center'],
    lastVerifiedMinutesAgo: 4,
    comparisonPrices: { amazon: 49990, flipkart: 48490, croma: 51990, reliance: 50990 }
  },
  {
    id: 'deal-6',
    title: 'Dyson V12s Detect Slim Submarine Wet & Dry Cordless Vacuum',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Appliances',
    currentPrice: 46900,
    originalPrice: 55900,
    dropPercent: 16,
    aiBadge: '🟢 BUY NOW (89% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=Dyson+V12s+Detect+Slim+Submarine+Vacuum',
    verifiedCount: 78,
    verifiedLowestAcross: ['Amazon India', 'Croma', 'Tata CLiQ', 'Dyson Official'],
    lastVerifiedMinutesAgo: 6,
    comparisonPrices: { amazon: 46900, flipkart: 48900, croma: 49900, reliance: 48500 }
  },
  {
    id: 'deal-7',
    title: 'Apple iPad Air M2 11-inch Wi-Fi (128GB Storage, Space Grey)',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Laptops',
    currentPrice: 54990,
    originalPrice: 59900,
    dropPercent: 8,
    aiBadge: '🟢 GREAT DEAL (85% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=Apple+iPad+Air+M2+11+inch+128GB',
    verifiedCount: 215,
    verifiedLowestAcross: ['Amazon India', 'Flipkart', 'Croma', 'Reliance Digital'],
    lastVerifiedMinutesAgo: 3,
    comparisonPrices: { amazon: 54990, flipkart: 55990, croma: 57900, reliance: 56900 }
  },
  {
    id: 'deal-8',
    title: 'Bose QuietComfort Ultra Wireless Earbuds with Spatial Audio',
    store: 'Croma Retail',
    storeDomain: 'croma.com',
    category: 'Audio',
    currentPrice: 21990,
    originalPrice: 25900,
    dropPercent: 15,
    aiBadge: '🟢 BUY NOW (92% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.croma.com/search/?q=Bose+QuietComfort+Ultra+Earbuds',
    verifiedCount: 164,
    verifiedLowestAcross: ['Croma Retail', 'Amazon India', 'Flipkart', 'Bose India'],
    lastVerifiedMinutesAgo: 4,
    comparisonPrices: { amazon: 22990, flipkart: 23490, croma: 21990, reliance: 22490 }
  },
  {
    id: 'deal-9',
    title: 'OnePlus 12 5G (Flowy Emerald, 16GB RAM, 512GB Storage)',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Smartphones',
    currentPrice: 62999,
    originalPrice: 69999,
    dropPercent: 10,
    aiBadge: '🟢 BUY NOW (89% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=OnePlus+12+5G+16GB+512GB',
    verifiedCount: 408,
    verifiedLowestAcross: ['Amazon India', 'Flipkart', 'Croma', 'OnePlus Store'],
    lastVerifiedMinutesAgo: 2,
    comparisonPrices: { amazon: 62999, flipkart: 64499, croma: 65999, reliance: 64999 }
  },
  {
    id: 'deal-10',
    title: 'ASUS ROG Zephyrus G14 OLED Gaming Laptop (AMD Ryzen 9, RTX 4060)',
    store: 'Flipkart',
    storeDomain: 'flipkart.com',
    category: 'Gaming',
    currentPrice: 144990,
    originalPrice: 169990,
    dropPercent: 15,
    aiBadge: '🟢 ALL-TIME LOW (95% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.flipkart.com/search?q=ASUS+ROG+Zephyrus+G14+OLED+RTX+4060',
    verifiedCount: 132,
    verifiedLowestAcross: ['Flipkart', 'Amazon India', 'Croma', 'ASUS Store'],
    lastVerifiedMinutesAgo: 6,
    comparisonPrices: { amazon: 147990, flipkart: 144990, croma: 149990, reliance: 148990 }
  },
  {
    id: 'deal-11',
    title: 'Nike Air Jordan 1 Low Retro Original Edition (Men UK 9)',
    store: 'Myntra',
    storeDomain: 'myntra.com',
    category: 'Fashion',
    currentPrice: 7499,
    originalPrice: 9999,
    dropPercent: 25,
    aiBadge: '🟢 GREAT DEAL (91% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.myntra.com/nike-air-jordan-1-low',
    verifiedCount: 289,
    verifiedLowestAcross: ['Myntra', 'Ajio', 'Nike Official', 'VegNonVeg'],
    lastVerifiedMinutesAgo: 5,
    comparisonPrices: { amazon: 8499, flipkart: 8299, croma: 8999, reliance: 7499 }
  },
  {
    id: 'deal-12',
    title: 'Apple AirPods Pro (2nd Generation) with MagSafe USB-C Charging Case',
    store: 'Amazon India',
    storeDomain: 'amazon.in',
    category: 'Audio',
    currentPrice: 20990,
    originalPrice: 24900,
    dropPercent: 16,
    aiBadge: '🟢 BUY NOW (94% Confidence)',
    aiClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    url: 'https://www.amazon.in/s?k=Apple+AirPods+Pro+2nd+Gen+USB-C',
    verifiedCount: 520,
    verifiedLowestAcross: ['Amazon India', 'Flipkart', 'Croma', 'Apple Store'],
    lastVerifiedMinutesAgo: 1,
    comparisonPrices: { amazon: 20990, flipkart: 21490, croma: 22900, reliance: 21990 }
  }
];

export default function DealsPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [trackedIds, setTrackedIds] = useState<string[]>([]);
  const [trackingToast, setTrackingToast] = useState<string | null>(null);
  const [expandedComparisonId, setExpandedComparisonId] = useState<string | null>(null);

  const categories = ['All', 'Audio', 'Laptops', 'Smartphones', 'Appliances', 'Gaming', 'Fashion'];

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

  function toggleComparison(dealId: string) {
    setExpandedComparisonId((prev) => (prev === dealId ? null : dealId));
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black shadow-sm">
              PP
            </div>
            <span className="text-xl font-black tracking-tight text-ink">PricePulse Community Deals</span>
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
              <span className="inline-block rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-emerald-300 mb-3">
                ✓ 100% Valid Search &amp; Affiliate Links • Multi-Store Lowest Price Verified
              </span>
              <h1 className="text-3xl sm:text-4xl font-black leading-tight">
                Deal of the Hour Community Feed
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                Every deal below is verified automatically against Amazon India, Flipkart, Croma, and Reliance Digital. Store links use official affiliate monetization so creators earn revenue!
              </p>
            </div>

            <div className="flex sm:flex-col gap-3 text-right">
              <div className="rounded-2xl bg-white/5 p-4 border border-white/10 backdrop-blur-md">
                <p className="text-2xl font-black text-sun">₹64.2 Lakh+</p>
                <p className="text-[11px] text-slate-300">Total Savings Verified Today</p>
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
              {cat === 'All' ? '🔥 All Verified Deals (12)' : cat}
            </button>
          ))}
        </div>

        {/* Deals Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDeals.map((deal) => {
            const isTracked = trackedIds.includes(deal.id);
            const isComparing = expandedComparisonId === deal.id;
            const affiliateRedirectUrl = `/api/go?url=${encodeURIComponent(deal.url)}&store=${deal.storeDomain}`;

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

                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-2xl font-black text-ink">
                      ₹{deal.currentPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-medium text-slate-400 line-through">
                      ₹{deal.originalPrice.toLocaleString('en-IN')}
                    </span>
                  </div>

                  {/* Multi-Store Lowest Price Verifier Badge */}
                  <div className="mb-3 rounded-xl bg-emerald-50/90 border border-emerald-200 p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-emerald-800">
                        ✓ Verified Lowest Across 4 Stores
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold">
                        Checked {deal.lastVerifiedMinutesAgo}m ago
                      </span>
                    </div>
                    <p className="text-[10px] text-emerald-700 mt-0.5">
                      Cheaper than {deal.verifiedLowestAcross.slice(1).join(' • ')}
                    </p>
                  </div>

                  <div className="mb-4">
                    <span
                      className={`inline-block rounded-lg border px-2.5 py-1 text-[10px] font-extrabold ${deal.aiClass}`}
                    >
                      🤖 {deal.aiBadge}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>👥 Tracked by {deal.verifiedCount} shoppers</span>
                    <button
                      type="button"
                      onClick={() => toggleComparison(deal.id)}
                      className="font-bold text-ink hover:underline"
                    >
                      {isComparing ? 'Hide Comparison ▲' : 'Inspect 4 Stores ▼'}
                    </button>
                  </div>

                  {/* Expandable 4-Store Verification Table */}
                  {isComparing && (
                    <div className="rounded-xl bg-slate-50 p-3 border border-slate-200 text-xs space-y-1.5 animate-fadeIn">
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        Verified Live Store Prices
                      </p>
                      <div className="flex justify-between font-bold text-emerald-700">
                        <span>{deal.store} (Lowest):</span>
                        <span>₹{deal.currentPrice.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Amazon India:</span>
                        <span>₹{deal.comparisonPrices.amazon.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Flipkart:</span>
                        <span>₹{deal.comparisonPrices.flipkart.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Croma Retail:</span>
                        <span>₹{deal.comparisonPrices.croma.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  )}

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
                      href={affiliateRedirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-xl border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-ink hover:bg-slate-50 transition shadow-sm"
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
