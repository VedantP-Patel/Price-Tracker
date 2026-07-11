'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState(false);

  // Calculate live password strength
  const passwordStrength = useMemo(() => {
    if (!password) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (password.length >= 8) score += 1;
    if (password.length >= 12) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500' };
    if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Good', color: 'bg-sun' };
    return { score: 4, label: 'Strong', color: 'bg-emerald-500' };
  }, [password]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!agreeTerms) {
      setError('Please agree to the Terms of Service & Privacy Policy to continue.');
      return;
    }

    setLoading(true);

    const response = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    setLoading(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({ error: 'Signup failed' }));
      setError(body.error || 'Signup failed');
      return;
    }

    setVerificationNotice(true);
    setTimeout(() => {
      router.push('/dashboard');
      router.refresh();
    }, 1800);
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
                Free Lifetime Account
              </span>
              <h2 className="text-3xl font-black leading-tight">
                Track Unlimited Products Across All Indian Stores.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Join thousands of shoppers saving money on electronics, fashion, and home appliances.
              </p>

              {/* Feature checklist */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-3 text-xs text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                    ✓
                  </span>
                  <span>Automated 15-minute price checks on Amazon & Flipkart</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                    ✓
                  </span>
                  <span>Instant Email alerts & Web Push notifications</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                    ✓
                  </span>
                  <span>Historical price trend chart & lowest price prediction</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Signup Card */}
          <div className="lg:col-span-6">
            <div className="card w-full p-8 border border-slate-200/80 shadow-xl bg-white">
              <div className="mb-6 text-center">
                <h1 className="text-2xl font-black text-ink">Create Free Account</h1>
                <p className="mt-1 text-xs text-slate-500">
                  Start tracking wishlist products in under 30 seconds.
                </p>
              </div>

              {verificationNotice ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-white text-2xl">
                    ✓
                  </div>
                  <h3 className="text-lg font-black text-emerald-900">Account Verified & Created!</h3>
                  <p className="text-xs text-emerald-800">
                    Welcome to PricePulse! Initial account verification successful. Redirecting you to your live dashboard...
                  </p>
                </div>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      className="input text-sm"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Vedant Patel"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Email Address <span className="text-coral">*</span>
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
                      Password <span className="text-coral">*</span>
                    </label>
                    <input
                      className="input text-sm"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                    />

                    {/* Live Password Strength Meter */}
                    {password ? (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-500">Password strength:</span>
                          <span
                            className={
                              passwordStrength.score <= 1
                                ? 'text-red-600'
                                : passwordStrength.score === 2
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                            }
                          >
                            {passwordStrength.label}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                            style={{ width: `${(passwordStrength.score / 4) * 100}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>

                  {/* Terms & Conditions Checkbox */}
                  <div className="pt-1">
                    <label className="inline-flex items-start gap-2.5 text-xs font-medium text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-ink accent-ink"
                      />
                      <span>
                        I verify my registration and agree to the{' '}
                        <button
                          type="button"
                          onClick={() => alert('PricePulse Terms of Service & Privacy Policy: We never sell your personal wishlist data.')}
                          className="font-bold text-ink underline"
                        >
                          Terms of Service
                        </button>{' '}
                        &amp; Privacy Policy.
                      </span>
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
                    {loading ? 'Verifying & Creating Account...' : 'Verify & Create Free Account'}
                  </button>
                </form>
              )}

              <p className="mt-6 text-center text-xs text-slate-600">
                Already have an account?{' '}
                <Link className="font-bold text-ink underline hover:text-coral" href="/login">
                  Sign In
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
