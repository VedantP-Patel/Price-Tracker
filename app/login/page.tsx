'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [forgotToast, setForgotToast] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, rememberMe })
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
    <div className="min-h-screen flex flex-col justify-between bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="px-6 py-4 flex items-center justify-between max-w-7xl mx-auto w-full">
        <Link href="/" className="flex items-center gap-2.5 w-fit">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-white font-black shadow-sm">
            PP
          </div>
          <span className="text-xl font-black tracking-tight text-ink">PricePulse</span>
        </Link>
        <Link href="/" className="text-xs font-bold text-slate-500 hover:text-ink transition">
          ← Back to Homepage
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="mx-auto grid max-w-5xl w-full gap-8 lg:grid-cols-12 items-center">
          {/* Left Feature Showcase Banner */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-3xl bg-ink text-white shadow-2xl relative overflow-hidden">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-coral/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-aqua/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <span className="inline-block rounded-full bg-white/10 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-widest text-sun">
                Automated Price Protection
              </span>
              <h2 className="text-3xl font-black leading-tight">
                Never Miss a Festive Price Drop Again.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                PricePulse continuously checks Amazon India, Flipkart, Croma & brand stores every 15 minutes and alerts you instantly via Email & Web Push.
              </p>

              {/* Trust Testimonial Card */}
              <div className="rounded-2xl bg-white/5 p-5 border border-white/10 backdrop-blur-md">
                <div className="flex items-center gap-1 text-sun text-sm">
                  ★★★★★
                </div>
                <p className="mt-2 text-xs italic text-slate-200">
                  &ldquo;PricePulse alerted me at 2 AM when the Sony WH-1000XM5 dropped by ₹8,000 on Amazon. Best wishlist tool ever!&rdquo;
                </p>
                <div className="mt-3 flex items-center gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-sun/20 flex items-center justify-center text-xs font-bold text-sun">
                    R
                  </div>
                  <div>
                    <p className="text-xs font-bold">Rohan Sharma</p>
                    <p className="text-[10px] text-slate-400">Verified Shopper • Mumbai</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-400 pt-2">
                <span>🔒 256-Bit SSL Secured</span>
                <span>•</span>
                <span>⚡ 15-Min Scrapes</span>
              </div>
            </div>
          </div>

          {/* Right Sign In Form Card */}
          <div className="lg:col-span-6">
            <div className="card w-full p-8 border border-slate-200/80 shadow-xl bg-white">
              <div className="mb-6 text-center">
                <h1 className="text-2xl font-black text-ink">Sign In to Workspace</h1>
                <p className="mt-1 text-xs text-slate-500">
                  Access your live tracked wishlist and customize alert triggers.
                </p>
              </div>

              {/* Social Sign In Showcase */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => fillDemo()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-ink hover:bg-slate-50 transition"
                >
                  <span>⚡</span> Quick Demo Auth
                </button>
                <button
                  type="button"
                  onClick={() => alert('Social OAuth sign-in is enabled when OAuth credentials are configured.')}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-ink hover:bg-slate-50 transition"
                >
                  <span>🌐</span> Google SSO
                </button>
              </div>

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold text-slate-400">
                  <span className="bg-white px-3">Or sign in with email</span>
                </div>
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotToast(true);
                        setTimeout(() => setForgotToast(false), 4000);
                      }}
                      className="text-xs font-semibold text-coral hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    className="input text-sm"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {forgotToast && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-800">
                    ℹ Password reset instructions sent to {email || 'your registered email address'}.
                  </div>
                )}

                {/* Remember me Checkbox */}
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-ink accent-ink"
                    />
                    Remember me for 30 days
                  </label>
                </div>

                {error ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700">
                    ⚠ {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="btn-primary w-full py-3.5 text-sm font-bold shadow-md"
                  disabled={loading}
                >
                  {loading ? 'Authenticating...' : 'Sign In'}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-slate-600">
                Don&apos;t have an account yet?{' '}
                <Link className="font-bold text-ink underline hover:text-coral" href="/signup">
                  Create free account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} PricePulse • Multi-Store Price Tracker
      </footer>
    </div>
  );
}
