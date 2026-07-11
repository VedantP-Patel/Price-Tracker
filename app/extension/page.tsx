'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function ExtensionPage() {
  const [copied, setCopied] = useState(false);

  const bookmarkletCode = `javascript:(function(){var u=window.location.href;if(u.indexOf('amazon.')===-1&&u.indexOf('flipkart.')===-1&&u.indexOf('croma.')===-1){alert('Please navigate to a product page on Amazon India, Flipkart, or Croma first!');return;}window.open(window.location.origin+'/dashboard?addUrl='+encodeURIComponent(u),'_blank');})();`;

  function copyBookmarklet() {
    navigator.clipboard.writeText(bookmarkletCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black shadow-sm">
              PP
            </div>
            <span className="text-xl font-black tracking-tight text-ink">PricePulse Extension Hub</span>
          </Link>
          <Link href="/dashboard" className="btn-primary px-4 py-2 text-xs font-bold">
            Back to Dashboard →
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 py-10 sm:px-6">
        {/* Header Hero */}
        <div className="text-center space-y-4 mb-10">
          <span className="inline-block rounded-full bg-coral/10 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-coral">
            ⚡ 1-Click Browser Companion
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-ink">
            Add Any Product in 1 Click While Shopping
          </h1>
          <p className="text-sm text-slate-500 max-w-xl mx-auto">
            Install the PricePulse Smart Bookmarklet into your browser. Never copy-paste long URLs manually again!
          </p>
        </div>

        {/* Interactive Drag to Bookmarks Card */}
        <div className="card p-8 border-2 border-dashed border-ink/30 bg-gradient-to-b from-white to-slate-50 shadow-xl text-center mb-10">
          <span className="inline-block rounded-full bg-sun/20 text-amber-900 font-bold text-xs px-3 py-1 mb-4">
            STEP 1 • DRAG BUTTON TO BOOKMARKS BAR
          </span>
          <div className="my-6">
            <a
              href={bookmarkletCode}
              onClick={(e) => {
                e.preventDefault();
                alert('Drag this button to your Browser Bookmarks Bar at the top of your screen!');
              }}
              className="inline-flex items-center gap-2.5 rounded-2xl bg-ink px-8 py-4 text-sm font-black text-white shadow-2xl hover:bg-coral hover:scale-105 transition cursor-grab active:cursor-grabbing"
            >
              <span>⚡ + Track with PricePulse</span>
            </a>
          </div>
          <p className="text-xs text-slate-500">
            👆 Drag the button above to your browser bookmarks bar (press <kbd className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-800 font-bold">Ctrl + Shift + B</kbd> or <kbd className="rounded bg-slate-200 px-1.5 py-0.5 text-slate-800 font-bold">Cmd + Shift + B</kbd> to show bookmarks bar).
          </p>
        </div>

        {/* Step-by-Step Instructions */}
        <div className="grid gap-6 sm:grid-cols-3 mb-10">
          <div className="card p-6 border border-slate-200/80 bg-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white font-black mb-4">
              1
            </div>
            <h3 className="text-sm font-black text-ink">Show Bookmarks Bar</h3>
            <p className="text-xs text-slate-500 mt-1">
              Ensure your browser bookmarks bar is visible at the top of Chrome, Edge, or Brave.
            </p>
          </div>
          <div className="card p-6 border border-slate-200/80 bg-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral text-white font-black mb-4">
              2
            </div>
            <h3 className="text-sm font-black text-ink">Drag Button Up</h3>
            <p className="text-xs text-slate-500 mt-1">
              Click and drag the black &apos;+ Track with PricePulse&apos; button up onto your bookmarks bar.
            </p>
          </div>
          <div className="card p-6 border border-slate-200/80 bg-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-black mb-4">
              3
            </div>
            <h3 className="text-sm font-black text-ink">1-Click Shopping</h3>
            <p className="text-xs text-slate-500 mt-1">
              While on Amazon or Flipkart, click the bookmarklet to instantly add the item to your tracker!
            </p>
          </div>
        </div>

        {/* Manual Copy Option */}
        <div className="card p-6 border border-slate-200/80 bg-white">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h3 className="text-sm font-black text-ink">Manual Bookmark Script</h3>
              <p className="text-xs text-slate-500">
                Prefer creating the bookmark manually? Copy the script below and paste it as a Bookmark URL.
              </p>
            </div>
            <button
              type="button"
              onClick={copyBookmarklet}
              className="btn-secondary px-4 py-2 text-xs font-bold"
            >
              {copied ? '✓ Copied Script' : '📋 Copy Script'}
            </button>
          </div>
          <pre className="rounded-xl bg-slate-900 p-4 text-[11px] text-slate-300 overflow-x-auto font-mono">
            {bookmarkletCode}
          </pre>
        </div>
      </main>
    </div>
  );
}
