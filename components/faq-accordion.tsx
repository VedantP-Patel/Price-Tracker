'use client';

import { useState } from 'react';

type FAQItem = {
  question: string;
  answer: string;
};

const FAQ_ITEMS: FAQItem[] = [
  {
    question: 'How often does PricePulse check product prices?',
    answer:
      'In Vercel Cron mode, PricePulse checks product prices every 15 minutes. In Queue Worker mode with BullMQ and Redis, scrapers can run continuously or on user-defined intervals with intelligent batching and automatic retry logic.'
  },
  {
    question: 'Which online stores and platforms are supported?',
    answer:
      'PricePulse currently supports Amazon India (.in), Flipkart (.com), Croma Electronics, and official brand flagships including Apple, Samsung, and Nike. Our scrapers use platform-specific CSS/DOM parsers along with JSON-LD microdata fallback extraction.'
  },
  {
    question: 'How do target price and percentage drop alerts work?',
    answer:
      'You can set two types of alerts per product: (1) Target Price (e.g., notify me if price drops below Rs 45,000) and (2) Percentage Drop Threshold (e.g., notify me on any drop ≥ 10%). When triggered, PricePulse delivers alerts via email (using Resend) and browser Push notifications.'
  },
  {
    question: 'What happens if an online store blocks or changes its layout?',
    answer:
      'Our scraper abstraction layer uses 100% Free Open-Source Anti-Block methods: realistic browser User-Agent rotation, universal JSON-LD Schema extraction, Open-Graph & Twitter Card meta tag extraction, and free proxy pool support without needing any paid proxy service.'
  },
  {
    question: 'Can I track unlimited products on my account?',
    answer:
      'Yes! You can add unlimited product URLs from any supported platform. Each tracked item maintains its own price history chart, lowest/highest price records, and alert preferences.'
  }
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <div className="text-center mb-10">
        <span className="rounded-full bg-aqua/20 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-ink">
          Frequently Asked Questions
        </span>
        <h2 className="mt-3 text-3xl font-black text-ink md:text-4xl">
          Everything You Need to Know
        </h2>
        <p className="mt-2 text-base text-slate-600">
          Got questions about how our multi-store automated price tracking works? Here are the answers.
        </p>
      </div>

      <div className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={item.question}
              className="card overflow-hidden transition-all border border-slate-200/80"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between px-6 py-4 text-left font-bold text-ink hover:bg-slate-50/80"
              >
                <span className="text-base sm:text-lg">{item.question}</span>
                <span className="ml-4 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-black text-slate-600">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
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
