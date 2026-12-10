import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { SettingsClient } from './settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        <header className="mb-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
            Account &amp; Notification Settings
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure free alert channels, public wishlist sharing, and personal API keys.
          </p>
        </header>

        <SettingsClient userEmail={user.email} userName={user.name} />
      </main>

      <Footer />
    </div>
  );
}
