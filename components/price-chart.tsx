'use client';

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import dayjs from 'dayjs';

type Point = {
  date: string;
  price: number;
};

export function PriceChart({ points }: { points: Point[] }) {
  if (!points || points.length === 0) {
    return (
      <div className="card flex h-80 flex-col items-center justify-center p-6 text-center">
        <span className="text-3xl">📊</span>
        <h3 className="mt-3 text-lg font-bold text-ink">Price History Initializing</h3>
        <p className="mt-1 text-sm text-slate-500">
          First scrape data point recorded. Additional data points will appear automatically after scheduled checks.
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden p-6 border border-slate-200/80 shadow-md">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
            Historical Data
          </span>
          <h3 className="text-xl font-black text-ink">Price Trend Timeline</h3>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
          {points.length} {points.length === 1 ? 'Record' : 'Records'} Logged
        </div>
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="priceColor" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#102A43" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#102A43" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={(value) => dayjs(value).format('DD MMM')}
              tick={{ fontSize: 12, fill: '#64748B' }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
              tick={{ fontSize: 12, fill: '#64748B' }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
              domain={['auto', 'auto']}
            />
            <Tooltip
              formatter={(value: unknown) => [
                `Rs ${Number(value).toLocaleString('en-IN')}`,
                'Scraped Price'
              ]}
              labelFormatter={(value) => dayjs(value).format('DD MMM YYYY, HH:mm')}
              contentStyle={{
                backgroundColor: '#102A43',
                borderRadius: '12px',
                border: 'none',
                color: '#fff',
                fontWeight: '600'
              }}
              labelStyle={{ color: '#94A3B8', fontSize: '12px' }}
            />
            <Area
              type="monotone"
              dataKey="price"
              stroke="#102A43"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#priceColor)"
              dot={{ r: 3, fill: '#102A43', stroke: '#fff', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#FF9900', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
