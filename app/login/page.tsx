'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Activity, ArrowLeft, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthError = searchParams.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const oauthMessage =
    oauthError === 'GoogleNotConfigured'
      ? 'Google OAuth is not configured on this server. Sign in with email & password.'
      : oauthError
      ? 'Google sign-in could not be completed. Please try again.'
      : null;
  const displayError = error || oauthMessage;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, rememberMe }),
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

  return (
    <div className="surface-card w-full p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Sign in to PricePulse
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Access your tracked products and alert configurations.
        </p>
      </div>

      <a href="/api/auth/google" className="btn-secondary mb-6 w-full py-2.5 text-xs">
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.3 8.9 5 12 5z"
          />
          <path
            fill="#4285F4"
            d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
          />
          <path
            fill="#FBBC05"
            d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.9z"
          />
          <path
            fill="#34A853"
            d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.2L1.6 16C3.5 19.8 7.4 23 12 23z"
          />
        </svg>
        Continue with Google
      </a>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-slate-200 dark:border-slate-800" />
        </div>
        <div className="relative flex justify-center text-[11px] font-semibold uppercase text-slate-400">
          <span className="bg-white px-3 dark:bg-[#121824]">Or with email</span>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Email address
          </label>
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              Forgot password?
            </Link>
          </div>
          <input
            className="input"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-teal-600"
          />
          Keep me signed in for 30 days
        </label>

        {displayError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
          >
            {displayError}
          </div>
        )}

        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
        New to PricePulse?{' '}
        <Link
          className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
          href="/signup"
        >
          Create a free account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col justify-between">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950">
            <Activity className="h-5 w-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            PricePulse
          </span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12">
          <div className="hidden rounded-2xl border border-slate-200 bg-slate-900 p-8 text-white dark:border-slate-800 dark:bg-slate-950 lg:col-span-6 lg:block">
            <h2 className="text-2xl font-extrabold leading-snug">
              Automated price intelligence across India&apos;s major stores.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Monitor price history checkpoints, EWMA fair-value bands, and instant free notifications across Telegram, Discord, Web Push, and Email.
            </p>
            <div className="mt-8 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              HttpOnly JWT sessions · Rate-limited auth · Zero tracking resale
            </div>
          </div>

          <div className="lg:col-span-6">
            <Suspense fallback={<div className="surface-card h-96 animate-pulse p-8" />}>
              <LoginForm />
            </Suspense>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} PricePulse
      </footer>
    </div>
  );
}
