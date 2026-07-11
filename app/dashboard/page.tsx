import { redirect } from 'next/navigation';
import Link from 'next/link';
import { NotificationBell } from '@/components/notification-bell';
import { LogoutButton } from '@/components/logout-button';
import { getSessionUser } from '@/lib/auth';
import { DashboardClient } from './dashboard-client';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <main className="mx-auto max-w-6xl p-6 pb-16">
      <header className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Dashboard</p>
          <h1 className="text-3xl font-black">Welcome back{user.name ? `, ${user.name}` : ''}</h1>
        </div>
        <div className="flex items-center gap-4">
          {user.role === 'ADMIN' ? (
            <Link href="/admin" className="btn-secondary">Admin</Link>
          ) : null}
          <NotificationBell />
          <LogoutButton />
        </div>
      </header>

      <DashboardClient />
    </main>
  );
}
