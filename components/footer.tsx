import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200/80 bg-white/70 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand & Mission */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black">
                PP
              </div>
              <span className="text-xl font-black tracking-tight text-ink">PricePulse</span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Automated multi-platform price tracking for Amazon, Flipkart, Croma, and brand flagships. Never overpay again.
            </p>
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>All Scrape Workers Operational</span>
            </div>
          </div>

          {/* Supported Stores */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Supported Platforms</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-700">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF9900]" />
                Amazon India (.in)
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2874F0]" />
                Flipkart (.com)
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E9DA]" />
                Croma Electronics
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-ink" />
                Official Brand Stores (Apple, Samsung, Nike)
              </li>
            </ul>
          </div>

          {/* Features & Navigation */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Features & Navigation</h3>
            <ul className="mt-4 space-y-2.5 text-sm font-semibold text-slate-700">
              <li>
                <Link href="/#demo" className="transition hover:text-ink">
                  Live Price Drop Analyzer
                </Link>
              </li>
              <li>
                <Link href="/#architecture" className="transition hover:text-ink">
                  Automated Scrape Queue
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-ink">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="transition hover:text-ink">
                  User Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Architecture & Tech Stack */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Powered By</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Next.js 14
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
                BullMQ + Redis
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Prisma + PostgreSQL
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Cheerio Scrapers
              </span>
              <span className="rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-xs font-semibold text-slate-700">
                Vercel Cron
              </span>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Built with resilience guards, automatic retries, and JSON-LD fallback parsing.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PricePulse. All rights reserved.</p>
          <div className="mt-3 sm:mt-0 flex gap-6">
            <Link href="/login" className="hover:text-ink">Sign In</Link>
            <Link href="/signup" className="hover:text-ink">Start Tracking</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
