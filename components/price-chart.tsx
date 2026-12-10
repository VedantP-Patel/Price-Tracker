'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import dayjs from 'dayjs';
import { BarChart3 } from 'lucide-react';

type Point = {
  date: string;
  price: number;
};

type RangeOption = '7D' | '30D' | '90D' | 'ALL';

export function PriceChart({
  points,
  targetPrice,
}: {
  points: Point[];
  targetPrice?: number | null;
}) {
  const [range, setRange] = useState<RangeOption>('30D');

  const filtered = useMemo(() => {
    if (!points || points.length === 0) return [];
    if (range === 'ALL') return points;
    const days = range === '7D' ? 7 : range === '30D' ? 30 : 90;
    const latestTs = new Date(points[points.length - 1].date).getTime();
    const cutoff = latestTs - days * 24 * 60 * 60 * 1000;
    const subset = points.filter((p) => new Date(p.date).getTime() >= cutoff);
    return subset.length > 0 ? subset : points;
  }, [points, range]);

  if (!points || points.length === 0) {
    return (
      <div className="surface-card flex h-72 flex-col items-center justify-center p-6 text-center">
        <BarChart3 className="h-8 w-8 text-slate-400" />
        <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
          Price History Initializing
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          Run a live check or wait for the next scheduled 15-minute cron run to record your first checkpoint.
        </p>
      </div>
    );
  }

  return (
    <div className="surface-card overflow-hidden p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Price Trend Ledger
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} recorded {filtered.length === 1 ? 'checkpoint' : 'checkpoints'}
            {targetPrice ? ` · Target line at ₹${targetPrice.toLocaleString('en-IN')}` : ''}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['7D', '30D', '90D', 'ALL'] as RangeOption[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setRange(opt)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                range === opt
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={filtered} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="priceAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0d9488" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#0d9488" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(value) => dayjs(value).format('DD MMM')}
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
              tick={{ fontSize: 11, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
              domain={['auto', 'auto']}
              width={76}
            />
            <Tooltip
              formatter={(value: unknown) => [
                `₹${Number(value).toLocaleString('en-IN')}`,
                'Recorded Price',
              ]}
              labelFormatter={(value) => dayjs(String(value ?? '')).format('DD MMM YYYY, HH:mm')}
              contentStyle={{
                backgroundColor: '#0f172a',
                borderRadius: '10px',
                border: '1px solid #334155',
                color: '#f8fafc',
                fontSize: '12px',
              }}
            />
            {targetPrice && targetPrice > 0 && (
              <ReferenceLine
                y={targetPrice}
                stroke="#d97706"
                strokeDasharray="4 4"
                label={{
                  value: `Target ₹${targetPrice.toLocaleString('en-IN')}`,
                  position: 'insideTopRight',
                  fill: '#d97706',
                  fontSize: 11,
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey="price"
              stroke="#0d9488"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#priceAreaFill)"
              dot={{ r: 3, fill: '#0d9488', stroke: '#ffffff', strokeWidth: 1.5 }}
              activeDot={{ r: 5, fill: '#0d9488', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
