'use client';

import { useEffect, useState } from 'react';

export default function SettingsPage() {
  const [emailNotify, setEmailNotify] = useState(true);
  const [pushNotify, setPushNotify] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/user/settings')
      .then((res) => res.json())
      .then((data) => {
        setEmailNotify(Boolean(data.emailNotify));
        setPushNotify(Boolean(data.pushNotify));
      })
      .catch(() => {
        setEmailNotify(true);
        setPushNotify(false);
      });
  }, []);

  async function save() {
    setSaving(true);
    await fetch('/api/user/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailNotify, pushNotify })
    });
    setSaving(false);
  }

  return (
    <main className="mx-auto max-w-3xl p-6 pb-16">
      <section className="card space-y-4 p-5">
        <h1 className="text-2xl font-black">Settings</h1>
        <label className="inline-flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={emailNotify} onChange={(e) => setEmailNotify(e.target.checked)} />
          Email notifications
        </label>
        <label className="inline-flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={pushNotify} onChange={(e) => setPushNotify(e.target.checked)} />
          Push notifications
        </label>
        <button className="btn-primary" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </section>
    </main>
  );
}
