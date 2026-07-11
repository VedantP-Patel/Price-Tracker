'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useMemo, useState } from 'react';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState(false);
  const [googleNotice, setGoogleNotice] = useState(false);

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
      body: JSON.stringify({ name, email, phone, password })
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
                Join thousands of shoppers saving money on electronics, fashion, and home appliances with instant WhatsApp &amp; Email alerts.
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
                  <span>Instant WhatsApp, SMS & Email price drop notifications</span>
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

              {/* Google Sign Up Button */}
              <div className="mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setGoogleNotice(true);
                    setTimeout(() => setGoogleNotice(false), 5000);
                  }}
                  className="w-full flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white py-3 text-xs font-bold text-ink shadow-sm hover:bg-slate-50 transition"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24">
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
                  Sign Up with Google
                </button>
              </div>

              {googleNotice && (
                <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-900">
                  ℹ To complete Google Sign-Up, configure your Google OAuth Client ID &amp; Secret in your production environment settings.
                </div>
              )}

              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-bold text-slate-400">
                  <span className="bg-white px-3">Or sign up with email &amp; phone</span>
                </div>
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

                  {/* Indian Mobile Number Input */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                      Mobile Number (for WhatsApp &amp; SMS Alerts)
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center rounded-l-xl border border-r-0 border-slate-200 bg-slate-100 px-3 text-xs font-bold text-slate-600">
                        +91
                      </span>
                      <input
                        className="input rounded-l-none text-sm"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="98765 43210 (optional)"
                      />
                    </div>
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
