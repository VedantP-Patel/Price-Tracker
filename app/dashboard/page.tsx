import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { DashboardClient } from './dashboard-client';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Live Workspace</p>
            </div>
            <h1 className="mt-1 text-3xl font-black text-ink sm:text-4xl">
              Welcome back{user.name ? `, ${user.name}` : ''}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span>Checking interval: 15 mins</span>
            <span>•</span>
            <span className="text-emerald-700">Auto-alerts enabled</span>
          </div>
        </header>

        <DashboardClient />
      </main>

      <Footer />
    </div>
  );
}
