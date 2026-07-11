'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NotificationBell } from './notification-bell';
import { LogoutButton } from './logout-button';

type NavbarUser = {
  name?: string | null;
  email?: string;
  role?: string;
} | null;

export function Navbar({ user }: { user?: NavbarUser }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  const isHome = pathname === '/';

  return (
    <header className="sticky top-0 z-50 mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <nav className="card flex items-center justify-between px-5 py-3.5 shadow-md transition-all">
        {/* Brand & Live Pulse Indicator */}
        <div className="flex items-center gap-3">
          <Link href="/" className="group flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white shadow-sm transition group-hover:bg-[#0b1f33]">
              <span className="text-lg font-black tracking-tighter">PP</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-ink">PricePulse</span>
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-aqua">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                LIVE SCRAPER V1.4
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <div className="hidden items-center gap-6 md:flex">
          <Link
            href="/deals"
            className="text-sm font-extrabold text-coral transition hover:opacity-80 flex items-center gap-1"
          >
            <span>🔥 Community Deals</span>
          </Link>
          <Link
            href={isHome ? '#demo' : '/#demo'}
            className="text-sm font-semibold text-slate-600 transition hover:text-ink"
          >
            Live Analyzer
          </Link>
          <Link
            href={isHome ? '#stores' : '/#stores'}
            className="text-sm font-semibold text-slate-600 transition hover:text-ink"
          >
            Supported Stores
          </Link>
          <Link
            href={isHome ? '#architecture' : '/#architecture'}
            className="text-sm font-semibold text-slate-600 transition hover:text-ink"
          >
            How It Works
          </Link>
          <Link
            href={isHome ? '#faq' : '/#faq'}
            className="text-sm font-semibold text-slate-600 transition hover:text-ink"
          >
            FAQ
          </Link>
        </div>

        {/* Right CTA / Logged in User actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              {user.role === 'ADMIN' ? (
                <Link
                  href="/admin"
                  className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-1.5 text-xs font-bold text-coral transition hover:bg-coral/20"
                >
                  Admin Console
                </Link>
              ) : null}
              <Link
                href="/dashboard"
                className="rounded-xl bg-slate-100 px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-slate-200"
              >
                Dashboard
              </Link>
              <Link
                href="/settings"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                title="Settings"
              >
                Settings
              </Link>
              <NotificationBell />
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary text-sm">
                Sign In
              </Link>
              <Link href="/signup" className="btn-primary text-sm">
                Start Free Tracking
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          type="button"
          aria-label="Toggle Navigation"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden"
        >
          {mobileOpen ? (
            <span className="text-xl font-bold">✕</span>
          ) : (
            <span className="text-xl font-bold">☰</span>
          )}
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="card mt-2 flex flex-col gap-4 p-5 md:hidden">
          <Link
            href="/deals"
            onClick={() => setMobileOpen(false)}
            className="text-sm font-extrabold text-coral"
          >
            🔥 Community Deals Feed
          </Link>
          <Link
            href={isHome ? '#demo' : '/#demo'}
            onClick={() => setMobileOpen(false)}
            className="text-sm font-semibold text-slate-700"
          >
            Live Analyzer Demo
          </Link>
          <Link
            href={isHome ? '#stores' : '/#stores'}
            onClick={() => setMobileOpen(false)}
            className="text-sm font-semibold text-slate-700"
          >
            Supported Stores
          </Link>
          <Link
            href={isHome ? '#architecture' : '/#architecture'}
            onClick={() => setMobileOpen(false)}
            className="text-sm font-semibold text-slate-700"
          >
            How It Works
          </Link>
          <Link
            href={isHome ? '#faq' : '/#faq'}
            onClick={() => setMobileOpen(false)}
            className="text-sm font-semibold text-slate-700"
          >
            FAQ
          </Link>
          <hr className="border-slate-200" />
          {user ? (
            <div className="flex flex-col gap-2.5">
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="btn-primary text-center text-sm"
              >
                Go to Dashboard
              </Link>
              <Link
                href="/settings"
                onClick={() => setMobileOpen(false)}
                className="btn-secondary text-center text-sm"
              >
                Settings
              </Link>
              {user.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-coral/10 py-2 text-center text-sm font-bold text-coral"
                >
                  Admin Console
                </Link>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-secondary text-center">
                Sign In
              </Link>
              <Link href="/signup" onClick={() => setMobileOpen(false)} className="btn-primary text-center">
                Start Free Tracking
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
