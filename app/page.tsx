import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl p-6 pb-20">
      <section className="card relative overflow-hidden p-8 md:p-12">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-sun/40 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-8 h-40 w-40 rounded-full bg-coral/40 blur-2xl" />

        <p className="mb-4 inline-block rounded-full bg-aqua/20 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-ink">
          PricePulse
        </p>
        <h1 className="max-w-3xl text-4xl font-black leading-tight text-ink md:text-6xl">
          Track prices across stores. Catch drops before everyone else.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-700">
          Monitor Amazon, Flipkart, Croma, and official brand stores with automated checks every few hours,
          trend charts, and instant drop alerts.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/signup" className="btn-primary">Start Tracking</Link>
          <Link href="/login" className="btn-secondary">Sign in</Link>
        </div>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          ['Smart scraping', 'Platform-specific parsers with fallback selectors and JSON-LD extraction.'],
          ['Reliable alerts', 'Price target and percentage drop triggers with cooldown safety.'],
          ['Actionable history', 'Visualize every price change over time with per-product charts.']
        ].map(([title, desc]) => (
          <article key={title} className="card p-5">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            <p className="mt-2 text-sm text-slate-700">{desc}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
