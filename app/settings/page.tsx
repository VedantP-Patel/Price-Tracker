import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
import { SettingsClient } from './settings-client';

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar user={user} />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
        <header className="mb-6">
          <p className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500">Account Configuration</p>
          <h1 className="text-3xl font-black text-ink">Notification Preferences</h1>
        </header>

        <SettingsClient userEmail={user.email} userName={user.name} />
      </main>

      <Footer />
    </div>
  );
}
