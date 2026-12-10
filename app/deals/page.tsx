import { getSessionUser } from '@/lib/auth';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { DealsClient } from './deals-client';

export const dynamic = 'force-dynamic';

export default async function DealsPage() {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <DealsClient isAuthenticated={Boolean(user)} />
      </main>
      <Footer />
    </div>
  );
}
