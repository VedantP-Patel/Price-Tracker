'use client';

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';

type Point = {
  date: string;
  price: number;
};

export function PriceChart({ points }: { points: Point[] }) {
  return (
    <div className="card p-4">
      <h3 className="mb-4 text-lg font-bold">Price History</h3>
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <XAxis
              dataKey="date"
              tickFormatter={(value) => dayjs(value).format('DD MMM')}
              tick={{ fontSize: 12 }}
            />
            <YAxis tickFormatter={(value) => `Rs ${value}`} tick={{ fontSize: 12 }} />
            <Tooltip
              formatter={(value) => [`Rs ${value}`, 'Price']}
              labelFormatter={(value) => dayjs(value).format('DD MMM YYYY HH:mm')}
            />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#102A43"
              strokeWidth={3}
              dot={{ r: 2 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
