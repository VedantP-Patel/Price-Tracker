'use client';

import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useUi } from '@/components/providers';

type FailureRow = {
  id: string;
  productId: string;
  createdAt: string;
  errorMessage: string | null;
  product: {
    domain: string;
    title: string;
  };
};

const PAGE_SIZE = 10;

export function AdminFailuresTable({ rows }: { rows: FailureRow[] }) {
  const { toast } = useUi();
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [page, setPage] = useState(1);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  const domains = useMemo(() => {
    return ['all', ...Array.from(new Set(rows.map((row) => row.product.domain))).sort()];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesDomain = domain === 'all' || row.product.domain === domain;
      if (!matchesDomain) return false;
      if (!q) return true;
      return `${row.product.title} ${row.product.domain} ${row.errorMessage || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [rows, query, domain]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  async function handleRescrape(productId: string) {
    setBusyProductId(productId);
    try {
      const response = await fetch('/api/scrape/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast(body.error || 'Failed to trigger re-scrape.', 'error');
      } else {
        toast('Re-scrape triggered successfully.', 'success');
      }
    } catch {
      toast('Network error while triggering re-scrape.', 'error');
    } finally {
      setBusyProductId(null);
    }
  }

  return (
    <section className="surface-card overflow-hidden">
      <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Scrape Failures</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Search and filter failed scrapes, then trigger manual re-checks.
        </p>
      </div>

      <div className="grid gap-3 border-b border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40 md:grid-cols-3">
        <input
          className="input"
          title="Search failures"
          placeholder="Search by product, domain, or error"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
        />

        <select
          className="input"
          title="Filter by domain"
          value={domain}
          onChange={(e) => {
            setDomain(e.target.value);
            setPage(1);
          }}
        >
          {domains.map((item) => (
            <option key={item} value={item}>
              {item === 'all' ? 'All domains' : item}
            </option>
          ))}
        </select>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          <span>Matching logs</span>
          <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
            {filtered.length}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Time</th>
              <th className="px-4 py-3 font-semibold">Domain</th>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Error</th>
              <th className="px-4 py-3 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pagedRows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-center text-slate-500 dark:text-slate-400" colSpan={5}>
                  No failure logs match the current filters.
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => (
                <tr key={row.id}>
                  <td className="tabular-nums px-4 py-3 text-slate-600 dark:text-slate-400">
                    {dayjs(row.createdAt).format('DD MMM YYYY, HH:mm:ss')}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                    {row.product.domain}
                  </td>
                  <td className="max-w-[260px] truncate px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {row.product.title}
                  </td>
                  <td className="max-w-[320px] truncate px-4 py-3 font-mono text-rose-600 dark:text-rose-400">
                    {row.errorMessage || '-'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="btn-secondary px-3 py-1.5 text-xs"
                      onClick={() => handleRescrape(row.productId)}
                      disabled={busyProductId === row.productId}
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          busyProductId === row.productId ? 'animate-spin' : ''
                        }`}
                      />
                      {busyProductId === row.productId ? 'Running' : 'Re-scrape'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs dark:border-slate-800">
        <p className="tabular-nums text-slate-600 dark:text-slate-400">
          Page {currentPage} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
          >
            Previous
          </button>
          <button
            type="button"
            className="btn-secondary px-3 py-1.5 text-xs"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
