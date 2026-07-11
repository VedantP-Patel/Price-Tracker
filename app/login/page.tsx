'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    setLoading(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: 'Login failed' }));
      setError(body.error || 'Login failed');
      return;
    }

    router.push('/dashboard');
    router.refresh();
  }

  function fillDemo() {
    setEmail('demo@pricepulse.in');
    setPassword('DemoPass123');
    setError(null);
  }

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <header className="p-6">
        <Link href="/" className="flex items-center gap-2.5 w-fit">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black">
            PP
          </div>
          <span className="text-xl font-black tracking-tight text-ink">PricePulse</span>
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-8">
        <div className="card w-full p-8 border border-slate-200/80 shadow-xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-black text-ink">Welcome back</h1>
            <p className="mt-1 text-xs text-slate-500">
              Sign in to your PricePulse account to access your tracked wishlist.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Email Address
              </label>
              <input
                className="input text-sm"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Password
              </label>
              <input
                className="input text-sm"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">
                ⚠ {error}
              </div>
            ) : null}

            <button
              type="submit"
              className="btn-primary w-full py-3 text-sm font-bold shadow-md"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <button
              type="button"
              onClick={fillDemo}
              className="text-xs font-semibold text-slate-500 underline hover:text-ink"
            >
              ⚡ Quick Fill Test Account
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600">
            Don&apos;t have an account yet?{' '}
            <Link className="font-bold text-ink underline hover:text-coral" href="/signup">
              Create free account
            </Link>
          </p>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PricePulse • Multi-Store Price Tracker
      </footer>
    </div>
  );
}
