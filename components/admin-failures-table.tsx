'use client';

import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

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

type Props = {
  rows: FailureRow[];
};

const PAGE_SIZE = 10;

export function AdminFailuresTable({ rows }: Props) {
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('all');
  const [page, setPage] = useState(1);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const domains = useMemo(() => {
    return ['all', ...Array.from(new Set(rows.map((row) => row.product.domain))).sort()];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesDomain = domain === 'all' || row.product.domain === domain;
      if (!matchesDomain) return false;

      if (!q) return true;
      const combined = `${row.product.title} ${row.product.domain} ${row.errorMessage || ''}`.toLowerCase();
      return combined.includes(q);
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
    setMessage(null);

    try {
      const response = await fetch('/api/scrape/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(body.error || 'Failed to trigger re-scrape.');
      } else {
        setMessage('Re-scrape triggered successfully.');
      }
    } catch {
      setMessage('Network error while triggering re-scrape.');
    } finally {
      setBusyProductId(null);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-lg font-bold">Scrape Failures</h2>
        <p className="mt-1 text-sm text-slate-600">Search and filter failures, then trigger one-click re-scrapes.</p>
      </div>

      <div className="grid gap-3 border-b border-slate-200 bg-slate-50 p-4 md:grid-cols-3">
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

        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
          <span>Total matches</span>
          <span className="font-semibold text-ink">{filtered.length}</span>
        </div>
      </div>

      {message ? (
        <div className="border-b border-slate-200 px-4 py-2 text-sm text-slate-700">{message}</div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-2 font-semibold">Time</th>
              <th className="px-4 py-2 font-semibold">Domain</th>
              <th className="px-4 py-2 font-semibold">Product</th>
              <th className="px-4 py-2 font-semibold">Error</th>
              <th className="px-4 py-2 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {pagedRows.length === 0 ? (
              <tr>
                <td className="px-4 py-3 text-slate-500" colSpan={5}>No failures found for the current filters.</td>
              </tr>
            ) : (
              pagedRows.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="px-4 py-2">{dayjs(row.createdAt).format('DD MMM YYYY, HH:mm:ss')}</td>
                  <td className="px-4 py-2">{row.product.domain}</td>
                  <td className="max-w-[300px] truncate px-4 py-2">{row.product.title}</td>
                  <td className="max-w-[360px] truncate px-4 py-2 text-red-700">{row.errorMessage || '-'}</td>
                  <td className="px-4 py-2">
                    <button
                      className="btn-secondary"
                      onClick={() => handleRescrape(row.productId)}
                      disabled={busyProductId === row.productId}
                    >
                      {busyProductId === row.productId ? 'Triggering...' : 'Re-scrape'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm">
        <p className="text-slate-600">
          Page {currentPage} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
            Previous
          </button>
          <button
            className="btn-secondary"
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
