'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';

export function LogoutButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const router = useRouter();

  return (
    <button
      type="button"
      className={`btn-secondary px-3 py-2 text-xs ${fullWidth ? 'w-full' : ''}`}
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        router.push('/login');
        router.refresh();
      }}
    >
      <LogOut className="h-3.5 w-3.5" />
      Sign out
    </button>
  );
}
