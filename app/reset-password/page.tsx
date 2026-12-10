'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') || '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    const body = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(body.error || 'Unable to reset password');
      return;
    }
    router.push('/login');
  }

  return (
    <div className="surface-card w-full max-w-md p-8">
      <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
        Set a new password
      </h1>
      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        <input
          type="password"
          required
          minLength={8}
          className="input"
          placeholder="New password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
            {error}
          </div>
        )}
        <button type="submit" disabled={loading || !token} className="btn-primary w-full">
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-slate-500">
        <Link href="/login" className="font-semibold text-teal-700 hover:underline">
          Return to login
        </Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Suspense fallback={<div className="surface-card h-56 w-full max-w-md animate-pulse p-8" />}>
        <ResetForm />
      </Suspense>
    </div>
  );
}
