import dayjs from 'dayjs';

type HistoryRow = {
  id: string;
  price: number;
  availability?: string;
  scrapedAt: string;
};

export function PriceHistoryTable({ rows }: { rows: HistoryRow[] }) {
  const sorted = [...rows].reverse().slice(0, 20);

  return (
    <div className="surface-card p-6">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          Checkpoint History
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Deduplicated price and availability records (newest first).
        </p>
      </div>

      {sorted.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No checkpoints recorded yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-3 py-2">Timestamp</th>
                <th className="px-3 py-2">Price</th>
                <th className="px-3 py-2">Availability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sorted.map((row) => (
                <tr key={row.id}>
                  <td className="tabular-nums px-3 py-2.5 text-slate-600 dark:text-slate-400">
                    {dayjs(row.scrapedAt).format('DD MMM YYYY, HH:mm')}
                  </td>
                  <td className="tabular-nums px-3 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                    ₹{Number(row.price).toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                    {row.availability || 'IN_STOCK'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
