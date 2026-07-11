'use client';

import { Bell } from 'lucide-react';
import { useEffect, useState } from 'react';

export function NotificationBell() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    fetch('/api/notifications')
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        const unread = Array.isArray(rows) ? rows.filter((n) => !n.read).length : 0;
        setCount(unread);
      })
      .catch(() => setCount(0));
  }, []);

  return (
    <div className="relative">
      <Bell className="h-5 w-5 text-ink" />
      {count > 0 && (
        <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-xs font-bold text-white">
          {count}
        </span>
      )}
    </div>
  );
}
