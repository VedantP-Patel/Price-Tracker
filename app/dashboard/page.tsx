import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { DashboardClient } from './dashboard-client';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              Watchlist{user.name ? ` · ${user.name}` : ''}
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Manage tracked URLs, target alerts, and shared wishlist visibility.
            </p>
          </div>
        </header>

        <Suspense
          fallback={
            <div className="surface-card h-40 animate-pulse p-6" />
          }
        >
          <DashboardClient userId={user.id} isWishlistPublic={user.isWishlistPublic} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
