'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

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

    router.push('/dashboard');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-6">
      <form onSubmit={submit} className="card w-full space-y-4 p-6">
        <h1 className="text-2xl font-black">Create account</h1>
        <input className="input" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (optional)" />
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 8 chars)" />
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating...' : 'Create account'}</button>
        <p className="text-sm text-slate-600">
          Already have one? <Link className="font-semibold underline" href="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
