'use client';

import { useState } from 'react';
import { Bookmark, Check, Copy } from 'lucide-react';
import { useUi } from '@/components/providers';

export function ExtensionClient() {
  const { toast } = useUi();
  const [copied, setCopied] = useState(false);

  const appOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const bookmarkletCode = `javascript:(function(){var u=window.location.href;window.open('${appOrigin}/dashboard?addUrl='+encodeURIComponent(u),'_blank');})();`;

  async function copyBookmarklet() {
    await navigator.clipboard.writeText(bookmarkletCode);
    setCopied(true);
    toast('Bookmarklet script copied to clipboard.', 'success');
    setTimeout(() => setCopied(false), 3000);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          1-Click Browser Bookmarklet
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Add any supported storefront product directly to your dashboard without installing a browser extension.
        </p>
      </div>

      <div className="surface-card border-dashed p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Drag to your bookmarks bar
        </p>

        <div className="my-6">
          <a
            href={bookmarkletCode}
            onClick={(e) => {
              e.preventDefault();
              toast('Drag this button up to your browser bookmarks bar.', 'info');
            }}
            className="btn-primary cursor-grab px-6 py-3 active:cursor-grabbing"
          >
            <Bookmark className="h-4 w-4" />
            Track with PricePulse
          </a>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Press <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:bg-slate-800 dark:text-slate-200">Ctrl+Shift+B</kbd> or <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:bg-slate-800 dark:text-slate-200">Cmd+Shift+B</kbd> to toggle the bookmarks bar.
        </p>
      </div>

      <div className="surface-card p-6">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Manual Bookmark URL
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Copy and paste into a new bookmark&apos;s URL field.
            </p>
          </div>
          <button type="button" onClick={copyBookmarklet} className="btn-secondary px-3 py-1.5 text-xs">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-[11px] text-slate-200">
          {bookmarkletCode}
        </pre>
      </div>
    </div>
  );
}
