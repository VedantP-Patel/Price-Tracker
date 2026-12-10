import Link from 'next/link';
import { ArrowRight, Bell, Cpu, Database, ShieldCheck, Store, Zap } from 'lucide-react';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { LandingDemo } from '@/components/landing-demo';
import { FaqAccordion } from '@/components/faq-accordion';

export default async function HomePage() {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 md:pt-20 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-5xl lg:text-6xl">
              Track storefront prices with statistical precision.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
              Monitor Amazon, Flipkart, Croma, Reliance Digital, and official brand stores on a 15-minute schedule. Receive instant alerts via Telegram, Discord, Web Push, ntfy, or Email the moment prices hit your target.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href={user ? '/dashboard' : '/signup'} className="btn-primary px-6 py-3 text-sm">
                {user ? 'Open Dashboard' : 'Start Tracking Free'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="#demo" className="btn-secondary px-6 py-3 text-sm">
                Try Alert Simulator
              </Link>
            </div>
          </div>

          <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: 'Stores', value: '5 Adapters' },
              { label: 'Schedule', value: 'Every 15 Min' },
              { label: 'Alert Channels', value: '5 Free Hooks' },
              { label: 'Scraper Engine', value: 'curl_cffi + TS' },
            ].map((item) => (
              <div key={item.label} className="surface-card p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {item.label}
                </p>
                <p className="mt-1 text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        <LandingDemo />

        {/* Supported Stores */}
        <section id="stores" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              Dedicated Storefront Adapters
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Each storefront adapter prioritizes embedded hydration JSON and Schema.org JSON-LD before falling back to DOM selectors.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                store: 'Amazon',
                domain: 'amazon.in / .com / .co.uk',
                notes: 'Canonical ASIN normalization, deal/MRP detection, and captcha challenge guard.',
              },
              {
                store: 'Flipkart',
                domain: 'flipkart.com',
                notes: 'Reads embedded __INITIAL_STATE__ pricing JSON to survive CSS class obfuscation.',
              },
              {
                store: 'Croma & Reliance',
                domain: 'croma.com · reliancedigital.in',
                notes: 'Extracts Next.js __NEXT_DATA__ and structured product offers for Indian electronics.',
              },
              {
                store: 'Brand Flagships',
                domain: 'apple.com · samsung.com · nike.com',
                notes: 'Universal Schema.org @graph JSON-LD and OpenGraph price extraction.',
              },
            ].map((item) => (
              <div key={item.store} className="surface-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <Store className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {item.domain}
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.store}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.notes}
                  </p>
                </div>
                <div className="mt-5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Link
                    href={user ? '/dashboard' : '/signup'}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                  >
                    Track URL
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture */}
        <section id="architecture" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="surface-card p-6 md:p-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
                Built for Free-Tier Reliability
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Zero paid proxies, zero paid cron plans, and minimal database storage overhead.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: Cpu,
                  title: 'Python TLS-Impersonating Engine',
                  desc: 'FastAPI + curl_cffi mimics real Chrome/Safari TLS fingerprints and parses HTML in C via selectolax.',
                },
                {
                  icon: Database,
                  title: 'Deduplicated History Ledger',
                  desc: 'Writes PriceHistory checkpoints only on price/stock changes or 24h heartbeats to protect free Postgres quotas.',
                },
                {
                  icon: Bell,
                  title: 'Unlimited Free Alert Hooks',
                  desc: 'Connect Telegram Bot, Discord, Slack, ntfy.sh, Browser Push, or free SMTP with anti-spam cooldowns.',
                },
              ].map((block) => {
                const Icon = block.icon;
                return (
                  <div
                    key={block.title}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <Icon className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {block.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {block.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  GitHub Actions 15-min Cron
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  SSRF &amp; Open-Redirect Protected
                </span>
              </div>
              <Link href={user ? '/dashboard' : '/signup'} className="btn-primary text-xs">
                {user ? 'Go to Dashboard' : 'Create Free Account'}
              </Link>
            </div>
          </div>
        </section>

        <FaqAccordion />
      </main>

      <Footer />
    </div>
  );
}
