'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

type FAQItem = {
  question: string;
  answer: string;
};

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How does PricePulse run 15-minute checks for free?',
    answer:
      'PricePulse ships with a GitHub Actions workflow and a Cloudflare Worker template that securely invoke /api/cron/price-check every 15 minutes using your CRON_SECRET — completely bypassing Vercel Hobby daily cron limits at zero cost. You can also run the standalone BullMQ + Redis worker.',
  },
  {
    question: 'Which stores are currently supported?',
    answer:
      'Supported storefronts are Amazon (amazon.in, amazon.com, amazon.co.uk), Flipkart, Croma, Reliance Digital, and official brand flagships (Apple, Samsung, Nike, Sony India).',
  },
  {
    question: 'How does the Python scraper avoid blocks without paid proxies?',
    answer:
      'The optional Python 3.11+ FastAPI microservice uses curl_cffi to impersonate real Chrome/Safari TLS JA3/JA4 fingerprints and prioritizes embedded hydration JSON (__INITIAL_STATE__, __NEXT_DATA__) and Schema.org JSON-LD before falling back to selectolax CSS selectors.',
  },
  {
    question: 'Which free notification channels are included?',
    answer:
      'Every account includes in-app alerts plus unlimited free Telegram Bot alerts, Discord & Slack webhooks, ntfy.sh mobile/desktop push, browser VAPID Web Push, and email via Resend or any free SMTP provider (such as Brevo or Gmail App Passwords).',
  },
  {
    question: 'How is price history stored efficiently on free database tiers?',
    answer:
      'Instead of duplicating identical rows on every check, PricePulse writes a new PriceHistory checkpoint only when the price or stock availability changes, or once per 24-hour heartbeat — reducing database growth by roughly 85%.',
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
          Frequently Asked Questions
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Architecture, scheduling, anti-bot scraping, and free-tier deployment details.
        </p>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.question} className="surface-card overflow-hidden">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-slate-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/60 sm:text-base"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`ml-4 h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-200 px-5 py-4 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
