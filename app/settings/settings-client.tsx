'use client';

import { useEffect, useState } from 'react';

export function SettingsClient({ userEmail, userName }: { userEmail: string; userName?: string | null }) {
  const [phone, setPhone] = useState('');
  const [emailNotify, setEmailNotify] = useState(true);
  const [pushNotify, setPushNotify] = useState(false);
  const [whatsappNotify, setWhatsappNotify] = useState(true);
  const [smsNotify, setSmsNotify] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    fetch('/api/user/settings')
      .then((res) => res.json())
      .then((data) => {
        setEmailNotify(Boolean(data.emailNotify));
        setPushNotify(Boolean(data.pushNotify));
        setWhatsappNotify(Boolean(data.whatsappNotify));
        setSmsNotify(Boolean(data.smsNotify));
        setPhone(data.phone || '');
      })
      .catch(() => {
        setEmailNotify(true);
        setPushNotify(false);
        setWhatsappNotify(true);
        setSmsNotify(false);
      });
  }, []);

  async function save() {
    setSaving(true);
    setSavedSuccess(false);
    await fetch('/api/user/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailNotify,
        pushNotify,
        whatsappNotify,
        smsNotify
      })
    });
    setSaving(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  }

  return (
    <div className="space-y-6">
      <section className="card p-6 md:p-8 border border-slate-200/80 shadow-md">
        <h2 className="text-xl font-bold text-ink">User Profile &amp; Contact Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Account Name</label>
            <input
              type="text"
              disabled
              value={userName || 'PricePulse User'}
              className="input mt-1 bg-slate-100 text-slate-600 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Email Address</label>
            <input
              type="email"
              disabled
              value={userEmail}
              className="input mt-1 bg-slate-100 text-slate-600 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Registered Mobile (+91)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98765 43210"
              className="input mt-1 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="card space-y-6 p-6 md:p-8 border border-slate-200/80 shadow-md">
        <div>
          <h2 className="text-xl font-bold text-ink">Global Alert Channels</h2>
          <p className="text-xs text-slate-500 mt-1">
            Toggle which communication channels receive instant notifications when your price targets are reached.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 transition">
            <div>
              <p className="text-sm font-bold text-ink">WhatsApp Instant Alerts</p>
              <p className="text-xs text-slate-500">
                Receive price drop notifications directly on WhatsApp via Twilio/Meta API.
              </p>
            </div>
            <input
              type="checkbox"
              checked={whatsappNotify}
              onChange={(e) => setWhatsappNotify(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-ink accent-ink"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 transition">
            <div>
              <p className="text-sm font-bold text-ink">Email Notifications</p>
              <p className="text-xs text-slate-500">
                Receive HTML price drop emails with savings summary and direct store links.
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailNotify}
              onChange={(e) => setEmailNotify(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-ink accent-ink"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 transition">
            <div>
              <p className="text-sm font-bold text-ink">SMS Text Alerts</p>
              <p className="text-xs text-slate-500">
                Receive quick SMS alerts to your registered +91 mobile number.
              </p>
            </div>
            <input
              type="checkbox"
              checked={smsNotify}
              onChange={(e) => setSmsNotify(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-ink accent-ink"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-slate-200 p-4 cursor-pointer hover:bg-slate-50 transition">
            <div>
              <p className="text-sm font-bold text-ink">Web Push Notifications</p>
              <p className="text-xs text-slate-500">
                Receive browser push alerts on desktop or mobile without opening email.
              </p>
            </div>
            <input
              type="checkbox"
              checked={pushNotify}
              onChange={(e) => setPushNotify(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 text-ink accent-ink"
            />
          </label>
        </div>

        <div className="flex items-center gap-4 pt-2">
          <button className="btn-primary px-6 py-2.5 text-sm font-bold shadow-sm" onClick={save} disabled={saving}>
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-700">✓ Settings saved successfully!</span>
          )}
        </div>
      </section>
    </div>
  );
}
