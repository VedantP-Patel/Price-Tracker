'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BellRing, CheckCircle2, Clock, TrendingDown } from 'lucide-react';

type DemoProduct = {
  id: string;
  name: string;
  store: string;
  domain: string;
  mrp: number;
  currentPrice: number;
  lowestPrice: number;
  highestPrice: number;
  history: { day: string; price: number }[];
};

const DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: 'sony-xm5',
    name: 'Sony WH-1000XM5 Wireless Noise Cancelling Headphones (Black)',
    store: 'Amazon India',
    domain: 'amazon.in',
    mrp: 34990,
    currentPrice: 24989,
    lowestPrice: 24989,
    highestPrice: 34990,
    history: [
      { day: '1 Jun', price: 34990 },
      { day: '8 Jun', price: 32990 },
      { day: '15 Jun', price: 28990 },
      { day: '22 Jun', price: 26990 },
      { day: '29 Jun', price: 25490 },
      { day: '6 Jul', price: 24989 },
    ],
  },
  {
    id: 'apple-iphone-15',
    name: 'Apple iPhone 15 (128 GB) — Blue',
    store: 'Flipkart',
    domain: 'flipkart.com',
    mrp: 79900,
    currentPrice: 65499,
    lowestPrice: 65499,
    highestPrice: 79900,
    history: [
      { day: '1 Jun', price: 79900 },
      { day: '8 Jun', price: 74900 },
      { day: '15 Jun', price: 71900 },
      { day: '22 Jun', price: 68900 },
      { day: '29 Jun', price: 66900 },
      { day: '6 Jul', price: 65499 },
    ],
  },
  {
    id: 'macbook-air-m2',
    name: 'Apple MacBook Air M2 13-inch (8GB, 256GB SSD)',
    store: 'Croma',
    domain: 'croma.com',
    mrp: 114900,
    currentPrice: 89990,
    lowestPrice: 89990,
    highestPrice: 114900,
    history: [
      { day: '1 Jun', price: 114900 },
      { day: '8 Jun', price: 109900 },
      { day: '15 Jun', price: 102900 },
      { day: '22 Jun', price: 96900 },
      { day: '29 Jun', price: 92900 },
      { day: '6 Jul', price: 89990 },
    ],
  },
];

export function LandingDemo() {
  const [selected, setSelected] = useState<DemoProduct>(DEMO_PRODUCTS[0]);
  const [targetPrice, setTargetPrice] = useState<number>(26000);

  const dropAmount = selected.mrp - selected.currentPrice;
  const dropPercent = ((dropAmount / selected.mrp) * 100).toFixed(1);
  const willTrigger = selected.currentPrice <= targetPrice;

  function selectProduct(item: DemoProduct) {
    setSelected(item);
    setTargetPrice(Math.round(item.currentPrice * 1.04));
  }

  return (
    <section id="demo" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Interactive Alert Threshold Simulator
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Sample dataset showing how PricePulse records price checkpoints and evaluates target thresholds.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEMO_PRODUCTS.map((item) => {
            const active = selected.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectProduct(item)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white dark:border-teal-500 dark:bg-teal-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {item.store}
              </button>
            );
          })}
        </div>
      </div>

      <div className="surface-card grid gap-8 p-6 md:grid-cols-12 md:p-8">
        <div className="flex flex-col justify-between space-y-6 md:col-span-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>{selected.store}</span>
              <span>·</span>
              <span className="font-mono">{selected.domain}</span>
            </div>

            <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
              {selected.name}
            </h3>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-3xl font-extrabold text-slate-900 dark:text-slate-100 sm:text-4xl">
                ₹{selected.currentPrice.toLocaleString('en-IN')}
              </span>
              <span className="tabular-nums text-base font-medium text-slate-400 line-through">
                ₹{selected.mrp.toLocaleString('en-IN')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <TrendingDown className="h-3.5 w-3.5" />
                {dropPercent}% below MRP
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Lowest
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-emerald-700 dark:text-emerald-400">
                ₹{selected.lowestPrice.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Highest
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-800 dark:text-slate-200">
                ₹{selected.highestPrice.toLocaleString('en-IN')}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Savings
              </p>
              <p className="tabular-nums mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                ₹{dropAmount.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Target Price Trigger
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  willTrigger
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {willTrigger ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Alert fires
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" />
                    Watching
                  </>
                )}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <input
                type="range"
                aria-label="Target price slider"
                min={Math.round(selected.lowestPrice * 0.85)}
                max={selected.mrp}
                step={500}
                value={targetPrice}
                onChange={(e) => setTargetPrice(Number(e.target.value))}
                className="h-2 flex-1 cursor-pointer accent-teal-600"
              />
              <span className="tabular-nums min-w-24 text-right font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                ₹{targetPrice.toLocaleString('en-IN')}
              </span>
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {willTrigger
                ? `Live price (₹${selected.currentPrice.toLocaleString('en-IN')}) is at or below your threshold. Telegram, Discord, Email, and Web Push alerts fire automatically.`
                : `Slide target above ₹${selected.currentPrice.toLocaleString('en-IN')} to test an instant threshold trigger.`}
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-900 p-6 text-white dark:border-slate-800 dark:bg-slate-950 md:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sample Price Trajectory
              </span>
              <BellRing className="h-4 w-4 text-teal-400" />
            </div>
            <p className="mt-1 text-xs text-slate-400">Deduplicated checkpoints across 6 weeks</p>
          </div>

          <div className="my-6 flex h-40 items-end justify-between gap-2 pt-4">
            {selected.history.map((point) => {
              const min = selected.lowestPrice * 0.94;
              const max = selected.mrp * 1.02;
              const pct = Math.max(18, Math.min(100, ((point.price - min) / (max - min)) * 100));
              const isLowest = point.price === selected.lowestPrice;
              return (
                <div key={point.day} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="tabular-nums font-mono text-[10px] text-slate-400">
                    ₹{Math.round(point.price / 1000)}k
                  </span>
                  <div className="flex h-24 w-full items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        isLowest ? 'bg-teal-400' : 'bg-slate-600'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400">{point.day}</span>
                </div>
              );
            })}
          </div>

          <Link
            href="/signup"
            className="inline-flex w-full items-center justify-center rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
          >
            Start tracking your own products
          </Link>
        </div>
      </div>
    </section>
  );
}
