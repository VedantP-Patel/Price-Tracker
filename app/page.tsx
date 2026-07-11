import Link from 'next/link';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { LandingDemo } from '@/components/landing-demo';
import { FaqAccordion } from '@/components/faq-accordion';

export default async function HomePage() {
  const user = await getSessionUser();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-12 pb-16 md:pt-20 md:pb-24">
          {/* Ambient Glowing Blobs */}
          <div className="pointer-events-none absolute left-1/2 top-10 -z-10 h-96 w-96 -translate-x-1/2 rounded-full bg-sun/30 blur-3xl opacity-70" />
          <div className="pointer-events-none absolute right-10 top-40 -z-10 h-80 w-80 rounded-full bg-coral/25 blur-3xl opacity-60" />
          <div className="pointer-events-none absolute left-10 top-60 -z-10 h-80 w-80 rounded-full bg-aqua/25 blur-3xl opacity-60" />

          <div className="mx-auto max-w-6xl px-4 sm:px-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-ink shadow-sm backdrop-blur">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Real-Time Automated Price Intelligence
            </div>

            <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-black tracking-tight text-ink sm:text-6xl lg:text-7xl leading-[1.08]">
              Track Prices Across India&apos;s Top Stores.{' '}
              <span className="bg-gradient-to-r from-[#FF9900] via-[#F28482] to-[#2874F0] bg-clip-text text-transparent">
                Catch Drops First.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg sm:text-xl font-normal text-slate-700 leading-relaxed">
              Automated 15-minute price monitoring for <strong className="font-semibold text-ink">Amazon</strong>,{' '}
              <strong className="font-semibold text-ink">Flipkart</strong>,{' '}
              <strong className="font-semibold text-ink">Croma</strong>, and brand flagships. Instant notifications via Email & Push the second prices drop.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/signup"
                className="btn-primary px-8 py-3.5 text-base font-bold shadow-lg transition hover:shadow-xl"
              >
                Start Tracking Free →
              </Link>
              <Link
                href="#demo"
                className="btn-secondary px-6 py-3.5 text-base font-bold bg-white/80 backdrop-blur"
              >
                Try Interactive Demo
              </Link>
            </div>

            {/* Live Stats Bar */}
            <div className="mx-auto mt-14 max-w-4xl grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                { label: 'Supported Stores', value: 'Amazon, Flipkart+' },
                { label: 'Check Interval', value: 'Every 15 Mins' },
                { label: 'Alert Channels', value: 'Email + Push' },
                { label: 'Scraper Engine', value: 'Cheerio + JSON-LD' }
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="card p-4 text-center border-white/90 bg-white/70 shadow-sm backdrop-blur"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{metric.label}</p>
                  <p className="mt-1 text-base sm:text-lg font-black text-ink">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live Interactive Demo Section */}
        <LandingDemo />

        {/* Supported Stores Showcase */}
        <section id="stores" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center mb-12">
            <span className="rounded-full bg-coral/20 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-ink">
              Multi-Platform Compatibility
            </span>
            <h2 className="mt-3 text-3xl font-black text-ink md:text-5xl">
              All Your Favorite Stores in One Dashboard
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
              Paste any product URL. Our platform-specific adapters automatically extract normalized titles, MRPs, live prices, and stock status.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                store: 'Amazon India',
                domain: 'amazon.in',
                color: '#FF9900',
                badgeBg: 'bg-[#FF9900]/10 text-[#D97706]',
                features: ['ASIN Normalization', 'Lightning Deals', 'JSON-LD + DOM Fallback'],
                status: '99.9% Success Rate'
              },
              {
                store: 'Flipkart',
                domain: 'flipkart.com',
                color: '#2874F0',
                badgeBg: 'bg-[#2874F0]/10 text-[#1D4ED8]',
                features: ['FSN Parsing', 'Big Billion Drop Alerts', 'Price History Sparklines'],
                status: '99.8% Success Rate'
              },
              {
                store: 'Croma Electronics',
                domain: 'croma.com',
                color: '#00B4A0',
                badgeBg: 'bg-[#00B4A0]/10 text-[#008B7A]',
                features: ['Electronics Tracking', 'Bank Offer Highlights', 'Stock Status Guard'],
                status: '99.9% Success Rate'
              },
              {
                store: 'Brand Flagships',
                domain: 'apple.com / nike.com',
                color: '#102A43',
                badgeBg: 'bg-ink/10 text-ink',
                features: ['Apple / Samsung / Nike', 'Schema.org Extraction', 'Official Price Drops'],
                status: '100% Success Rate'
              }
            ].map((platform) => (
              <div
                key={platform.store}
                className="card flex flex-col justify-between p-6 transition hover:translate-y-[-4px] hover:shadow-lg"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-400">{platform.domain}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${platform.badgeBg}`}>
                      ACTIVE
                    </span>
                  </div>

                  <h3 className="mt-3 text-xl font-black text-ink">{platform.store}</h3>

                  <ul className="mt-4 space-y-2 text-xs font-semibold text-slate-600">
                    {platform.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-3 flex items-center justify-between text-xs font-bold text-emerald-700">
                  <span>● {platform.status}</span>
                  <Link href="/signup" className="text-ink hover:underline">
                    Track →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works / Automation Architecture */}
        <section id="architecture" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="card overflow-hidden bg-ink text-white p-8 md:p-12 shadow-xl">
            <div className="max-w-3xl">
              <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-sun">
                Engineered for Reliability
              </span>
              <h2 className="mt-4 text-3xl font-black md:text-5xl">
                How PricePulse Works Behind the Scenes
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Whether deployed on Vercel Cron or a persistent BullMQ + Redis worker, our scrape engine guarantees resilient price detection without spamming your inbox.
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: '01',
                  title: 'URL Normalization & Scrape',
                  desc: 'We clean tracking tags, extract unique external IDs (ASIN/FSN), and parse prices using resilient CSS selectors and JSON-LD structured data.'
                },
                {
                  step: '02',
                  title: 'Aggregate History & Analysis',
                  desc: 'Every successful check updates the product lowest and highest price records and appends a timestamped data point to your interactive chart.'
                },
                {
                  step: '03',
                  title: 'Instant Multi-Channel Alerts',
                  desc: 'When current price drops below your target or exceeds your percentage threshold, email and push alerts fire with anti-spam cooldown protection.'
                }
              ].map((card) => (
                <div key={card.step} className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
                  <span className="font-mono text-2xl font-black text-sun">{card.step}</span>
                  <h3 className="mt-3 text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-6 text-sm">
              <span className="text-slate-300">Ready to start tracking your wishlist automatically?</span>
              <Link
                href="/signup"
                className="rounded-xl bg-sun px-6 py-2.5 font-bold text-ink transition hover:bg-yellow-400"
              >
                Create Free Account →
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ Accordion Section */}
        <FaqAccordion />

        {/* Final CTA Banner */}
        <section className="mx-auto max-w-5xl px-4 pb-12 sm:px-6">
          <div className="card text-center p-10 md:p-14 bg-gradient-to-r from-white/95 via-white/85 to-white/95 border-white shadow-lg">
            <h2 className="text-3xl font-black text-ink md:text-4xl">
              Never Miss a Price Drop Again
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
              Join smart shoppers monitoring prices across Amazon, Flipkart, Croma, and brand stores. Setup takes less than 30 seconds.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/signup" className="btn-primary px-8 py-3.5 text-base font-bold">
                Start Tracking Free
              </Link>
              <Link href="/login" className="btn-secondary px-6 py-3.5 text-base font-bold">
                Sign In to Dashboard
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
