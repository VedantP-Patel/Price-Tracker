import dayjs from 'dayjs';
import { redirect } from 'next/navigation';
import { AdminFailuresTable } from '@/components/admin-failures-table';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

async function loadAdminData() {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return Promise.all([
    prisma.cronRunLog.findMany({
      orderBy: { startedAt: 'desc' },
      take: 20,
    }),
    prisma.scrapeJobLog.findMany({
      where: { status: { not: 'SUCCESS' } },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
      take: 250,
    }),
    prisma.product.aggregate({
      _count: { id: true },
      _max: { lastCheckedAt: true },
    }),
    prisma.scrapeJobLog.groupBy({
      by: ['status'],
      _count: { _all: true },
      where: {
        createdAt: {
          gte: since24h,
        },
      },
    }),
  ]);
}

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/dashboard');
  }

  const [recentCronRuns, recentFailedScrapes, productStats, scrapeLogStats] =
    await loadAdminData();

  const statusCountMap = new Map(scrapeLogStats.map((row) => [row.status, row._count._all]));
  const total24h = Array.from(statusCountMap.values()).reduce((a, b) => a + b, 0);
  const failures24h = total24h - (statusCountMap.get('SUCCESS') || 0);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            System Administration &amp; Scrape Telemetry
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monitor cron execution runs and inspect blocked or failed scrape attempts.
          </p>
        </header>

        <section className="mb-6 grid gap-4 md:grid-cols-4">
          <article className="surface-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Tracked Products
            </p>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {productStats._count.id}
            </p>
          </article>
          <article className="surface-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Scrapes (24h)
            </p>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900 dark:text-slate-100">
              {total24h}
            </p>
          </article>
          <article className="surface-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Non-Success (24h)
            </p>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
              {failures24h}
            </p>
          </article>
          <article className="surface-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Last Product Check
            </p>
            <p className="tabular-nums mt-2 text-lg font-bold text-slate-900 dark:text-slate-100">
              {productStats._max.lastCheckedAt
                ? dayjs(productStats._max.lastCheckedAt).format('DD MMM, HH:mm')
                : 'Never'}
            </p>
          </article>
        </section>

        <section className="surface-card mb-6 overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Recent Cron Runs
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Started</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Processed</th>
                  <th className="px-4 py-3 font-semibold">Success</th>
                  <th className="px-4 py-3 font-semibold">Failed</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentCronRuns.length === 0 ? (
                  <tr>
                    <td
                      className="px-4 py-6 text-center text-slate-500 dark:text-slate-400"
                      colSpan={6}
                    >
                      No cron runs logged yet.
                    </td>
                  </tr>
                ) : (
                  recentCronRuns.map((run) => (
                    <tr key={run.id}>
                      <td className="tabular-nums px-4 py-3 text-slate-700 dark:text-slate-300">
                        {dayjs(run.startedAt).format('DD MMM YYYY, HH:mm:ss')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            run.status === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : run.status === 'PARTIAL_SUCCESS'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {run.status}
                        </span>
                      </td>
                      <td className="tabular-nums px-4 py-3">{run.processed}</td>
                      <td className="tabular-nums px-4 py-3">{run.success}</td>
                      <td className="tabular-nums px-4 py-3">{run.failed}</td>
                      <td className="tabular-nums px-4 py-3">
                        {run.durationMs ? `${run.durationMs}ms` : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <AdminFailuresTable
          rows={recentFailedScrapes.map((row) => ({
            id: row.id,
            productId: row.productId,
            createdAt: row.createdAt.toISOString(),
            errorMessage: row.errorMessage,
            product: {
              domain: row.product.domain,
              title: row.product.title,
            },
          }))}
        />
      </main>

      <Footer />
    </div>
  );
}
