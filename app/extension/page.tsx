import { getSessionUser } from '@/lib/auth';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { ExtensionClient } from './extension-client';

export const dynamic = 'force-dynamic';

export default async function ExtensionPage() {
  const user = await getSessionUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <ExtensionClient />
      </main>
      <Footer />
    </div>
  );
}
