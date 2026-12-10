import Link from 'next/link';
import { Activity } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B0F17]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950">
                <Activity className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                PricePulse
              </span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Open-source price monitoring across major Indian storefronts and brand flagships with transparent statistical history.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Supported Stores
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li>Amazon (IN / US / UK)</li>
              <li>Flipkart</li>
              <li>Croma Electronics</li>
              <li>Reliance Digital</li>
              <li>Apple, Samsung, Nike, Sony</li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
              <li>
                <Link href="/deals" className="hover:text-teal-700 dark:hover:text-teal-400">
                  Live Tracked Deals
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-teal-700 dark:hover:text-teal-400">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/extension" className="hover:text-teal-700 dark:hover:text-teal-400">
                  Browser Bookmarklet
                </Link>
              </li>
              <li>
                <Link href="/settings" className="hover:text-teal-700 dark:hover:text-teal-400">
                  Alert Channels
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Stack
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                'Next.js 16',
                'React 19',
                'Tailwind v4',
                'Python FastAPI',
                'curl_cffi',
                'PostgreSQL',
              ].map((tech) => (
                <span
                  key={tech}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} PricePulse. Public listing metadata only.</p>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-slate-900 dark:hover:text-slate-100">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-slate-900 dark:hover:text-slate-100">
              Create account
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
