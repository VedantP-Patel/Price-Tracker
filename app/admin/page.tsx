import dayjs from 'dayjs';
import { redirect } from 'next/navigation';
import { AdminFailuresTable } from '@/components/admin-failures-table';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/dashboard');
  }

  const [recentCronRuns, recentFailedScrapes, productStats, scrapeLogStats] = await Promise.all([
    prisma.cronRunLog.findMany({
      orderBy: { startedAt: 'desc' },
      take: 20,
    }),
    prisma.scrapeJobLog.findMany({
      where: { status: 'FAILED' },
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
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  const statusCountMap = new Map(scrapeLogStats.map((row) => [row.status, row._count._all]));

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar user={user} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <header className="mb-6">
          <p className="text-xs uppercase tracking-[0.2em] font-bold text-coral">System Administration</p>
          <h1 className="text-3xl font-black text-ink">Monitoring & Scrape Logs</h1>
        </header>

      <section className="mb-6 grid gap-4 md:grid-cols-4">
        <article className="card p-4">
          <p className="text-sm text-slate-500">Tracked Products</p>
          <p className="mt-2 text-3xl font-black">{productStats._count.id}</p>
        </article>
        <article className="card p-4">
          <p className="text-sm text-slate-500">Scrapes (24h)</p>
          <p className="mt-2 text-3xl font-black">{Array.from(statusCountMap.values()).reduce((a, b) => a + b, 0)}</p>
        </article>
        <article className="card p-4">
          <p className="text-sm text-slate-500">Failures (24h)</p>
          <p className="mt-2 text-3xl font-black">{statusCountMap.get('FAILED') || 0}</p>
        </article>
        <article className="card p-4">
          <p className="text-sm text-slate-500">Last Product Check</p>
          <p className="mt-2 text-lg font-bold">
            {productStats._max.lastCheckedAt ? dayjs(productStats._max.lastCheckedAt).format('DD MMM, HH:mm') : 'Never'}
          </p>
        </article>
      </section>

      <section className="mb-6 card overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-lg font-bold">Recent Cron Runs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-2 font-semibold">Started</th>
                <th className="px-4 py-2 font-semibold">Status</th>
                <th className="px-4 py-2 font-semibold">Processed</th>
                <th className="px-4 py-2 font-semibold">Success</th>
                <th className="px-4 py-2 font-semibold">Failed</th>
                <th className="px-4 py-2 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody>
              {recentCronRuns.length === 0 ? (
                <tr>
                  <td className="px-4 py-3 text-slate-500" colSpan={6}>No cron runs yet.</td>
                </tr>
              ) : (
                recentCronRuns.map((run) => (
                  <tr key={run.id} className="border-t border-slate-100">
                    <td className="px-4 py-2">{dayjs(run.startedAt).format('DD MMM YYYY, HH:mm:ss')}</td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${
                          run.status === 'SUCCESS'
                            ? 'bg-emerald-100 text-emerald-700'
                            : run.status === 'PARTIAL_SUCCESS'
                            ? 'bg-amber-100 text-amber-700'
                            : run.status === 'FAILED'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {run.status}
                      </span>
                    </td>
                    <td className="px-4 py-2">{run.processed}</td>
                    <td className="px-4 py-2">{run.success}</td>
                    <td className="px-4 py-2">{run.failed}</td>
                    <td className="px-4 py-2">{run.durationMs ? `${run.durationMs}ms` : '-'}</td>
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
