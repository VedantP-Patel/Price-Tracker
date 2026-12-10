'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Bell, Copy, Key, Plus, Send, Share2, Trash2, Webhook } from 'lucide-react';
import { useUi } from '@/components/providers';

type ChannelRow = {
  id: string;
  type: 'DISCORD' | 'SLACK' | 'NTFY' | 'CUSTOM_WEBHOOK' | 'TELEGRAM';
  label: string;
  target: string;
  isEnabled: boolean;
  lastTestedAt?: string | null;
};

type ApiKeyRow = {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt?: string | null;
  createdAt: string;
};

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function SettingsClient({
  userEmail,
  userName,
}: {
  userEmail: string;
  userName?: string | null;
}) {
  const { toast } = useUi();

  const [userId, setUserId] = useState('');
  const [phone, setPhone] = useState('');
  const [emailNotify, setEmailNotify] = useState(true);
  const [pushNotify, setPushNotify] = useState(false);
  const [isWishlistPublic, setIsWishlistPublic] = useState(false);
  const [ntfyTopic, setNtfyTopic] = useState('');
  const [telegramConnected, setTelegramConnected] = useState(false);
  const [telegramToken, setTelegramToken] = useState('');
  const [telegramBotUsername, setTelegramBotUsername] = useState('');
  const [vapidPublicKey, setVapidPublicKey] = useState('');
  const [saving, setSaving] = useState(false);

  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [channelType, setChannelType] = useState<'DISCORD' | 'SLACK' | 'NTFY' | 'CUSTOM_WEBHOOK'>(
    'DISCORD'
  );
  const [channelLabel, setChannelLabel] = useState('');
  const [channelTarget, setChannelTarget] = useState('');
  const [testingChannelId, setTestingChannelId] = useState<string | null>(null);

  const [apiKeys, setApiKeys] = useState<ApiKeyRow[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [settingsRes, channelsRes, keysRes] = await Promise.all([
      fetch('/api/user/settings'),
      fetch('/api/user/channels'),
      fetch('/api/user/api-keys'),
    ]);

    if (settingsRes.ok) {
      const data = await settingsRes.json();
      setUserId(data.userId || '');
      setEmailNotify(Boolean(data.emailNotify));
      setPushNotify(Boolean(data.pushNotify));
      setIsWishlistPublic(Boolean(data.isWishlistPublic));
      setPhone(data.phone || '');
      setNtfyTopic(data.ntfyTopic || '');
      setTelegramConnected(Boolean(data.telegramConnected));
      setTelegramToken(data.telegramLinkToken || '');
      setTelegramBotUsername(data.telegramBotUsername || '');
      setVapidPublicKey(data.vapidPublicKey || '');
    }

    if (channelsRes.ok) {
      const list = await channelsRes.json();
      setChannels(Array.isArray(list) ? list : []);
    }

    if (keysRes.ok) {
      const list = await keysRes.json();
      setApiKeys(Array.isArray(list) ? list : []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/user/settings').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/user/channels').then((r) => (r.ok ? r.json() : [])),
      fetch('/api/user/api-keys').then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([data, channelList, keyList]) => {
        if (!active) return;
        if (data) {
          setUserId(data.userId || '');
          setEmailNotify(Boolean(data.emailNotify));
          setPushNotify(Boolean(data.pushNotify));
          setIsWishlistPublic(Boolean(data.isWishlistPublic));
          setPhone(data.phone || '');
          setNtfyTopic(data.ntfyTopic || '');
          setTelegramConnected(Boolean(data.telegramConnected));
          setTelegramToken(data.telegramLinkToken || '');
          setTelegramBotUsername(data.telegramBotUsername || '');
          setVapidPublicKey(data.vapidPublicKey || '');
        }
        setChannels(Array.isArray(channelList) ? channelList : []);
        setApiKeys(Array.isArray(keyList) ? keyList : []);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  async function savePreferences(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailNotify,
          pushNotify,
          isWishlistPublic,
          ntfyTopic: ntfyTopic.trim(),
          phone: phone.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Could not save settings');
      }
      toast('Preferences saved.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function enableBrowserPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      toast('This browser does not support Web Push notifications.', 'error');
      return;
    }
    if (!vapidPublicKey) {
      toast('VAPID_PUBLIC_KEY is not configured on this server yet.', 'info');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast('Browser notification permission was denied.', 'error');
        return;
      }

      const registration = await navigator.serviceWorker.register('/sw.js');
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const subJson = subscription.toJSON();
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: subJson.keys,
        }),
      });

      if (!res.ok) throw new Error('Failed to save browser push subscription');
      setPushNotify(true);
      toast('Browser Web Push notifications enabled.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Push setup failed', 'error');
    }
  }

  async function addChannel(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/user/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: channelType,
          label: channelLabel.trim(),
          target: channelTarget.trim(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Could not add channel');

      setChannelLabel('');
      setChannelTarget('');
      toast('Alert channel added.', 'success');
      loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to add channel', 'error');
    }
  }

  async function testChannel(channelId: string) {
    setTestingChannelId(channelId);
    try {
      const res = await fetch('/api/user/channels/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Test delivery failed');
      toast('Test alert sent successfully.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Test failed', 'error');
    } finally {
      setTestingChannelId(null);
    }
  }

  async function deleteChannel(id: string) {
    const res = await fetch(`/api/user/channels?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast('Channel removed.', 'success');
      loadAll();
    }
  }

  async function createApiKey(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch('/api/user/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newKeyName.trim() || 'Personal Key' }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Failed to generate API key');
      setRevealedKey(body.rawKey);
      setNewKeyName('');
      toast('API key created. Copy it now — it will not be shown again.', 'success');
      loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'API key creation failed', 'error');
    }
  }

  async function revokeApiKey(id: string) {
    const res = await fetch(`/api/user/api-keys?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      toast('API key revoked.', 'success');
      loadAll();
    }
  }

  const wishlistUrl =
    typeof window !== 'undefined' && userId ? `${window.location.origin}/wishlist/${userId}` : '';

  return (
    <div className="space-y-6">
      {/* Profile & Global Preferences */}
      <form onSubmit={savePreferences} className="surface-card space-y-6 p-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Profile &amp; Core Preferences
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Name
            </label>
            <input
              type="text"
              disabled
              value={userName || 'PricePulse Member'}
              className="input mt-1 opacity-75"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Email
            </label>
            <input type="email" disabled value={userEmail} className="input mt-1 opacity-75" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Indian Mobile (+91)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="input mt-1"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
              Free ntfy.sh Topic (Zero-Config Push)
            </label>
            <input
              type="text"
              value={ntfyTopic}
              onChange={(e) => setNtfyTopic(e.target.value)}
              placeholder="e.g. pricepulse-vedant-alerts"
              className="input mt-1 font-mono text-xs"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Subscribe to this topic in the free ntfy mobile app for instant push notifications.
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Public Shareable Wishlist
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Allow anyone with your link to view your active tracked items.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isWishlistPublic}
                onChange={(e) => setIsWishlistPublic(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
            </label>
            {isWishlistPublic && wishlistUrl && (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(wishlistUrl);
                  toast('Wishlist URL copied.', 'success');
                }}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                <Share2 className="h-3.5 w-3.5" />
                Copy public wishlist URL
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Email Alerts</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Delivered via Resend or configured free SMTP server.
              </p>
            </div>
            <input
              type="checkbox"
              checked={emailNotify}
              onChange={(e) => setEmailNotify(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
          </label>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Browser Web Push
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {pushNotify ? 'Subscribed on this browser' : 'Native OS notifications via VAPID'}
              </p>
            </div>
            <button type="button" onClick={enableBrowserPush} className="btn-secondary px-3 py-1.5 text-xs">
              <Bell className="h-3.5 w-3.5" />
              {pushNotify ? 'Re-sync' : 'Enable'}
            </button>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>

      {/* Free Telegram Bot Deep-Link */}
      <section className="surface-card p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Telegram Bot Alerts (Free Unlimited)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {telegramConnected
                ? 'Your Telegram chat is connected and receiving instant price alerts.'
                : telegramBotUsername
                ? 'Click below to open Telegram and press Start to link your account.'
                : `Configure TELEGRAM_BOT_TOKEN & TELEGRAM_BOT_USERNAME in .env, then send "/start ${telegramToken}" to your bot.`}
            </p>
          </div>

          {telegramBotUsername ? (
            <a
              href={`https://t.me/${telegramBotUsername}?start=${telegramToken}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary shrink-0 text-xs"
            >
              {telegramConnected ? 'Reconnect Telegram' : 'Connect Telegram'}
            </a>
          ) : (
            <span className="rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
              /start {telegramToken}
            </span>
          )}
        </div>
      </section>

      {/* Discord / Slack / Webhook Channels */}
      <section className="surface-card space-y-5 p-6">
        <div className="flex items-center gap-2">
          <Webhook className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Discord, Slack &amp; Webhook Channels
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saved directly to your account and verified with HTTPS SSRF guards.
            </p>
          </div>
        </div>

        <form onSubmit={addChannel} className="grid gap-3 sm:grid-cols-12">
          <select
            aria-label="Channel type"
            value={channelType}
            onChange={(e) =>
              setChannelType(e.target.value as 'DISCORD' | 'SLACK' | 'NTFY' | 'CUSTOM_WEBHOOK')
            }
            className="input sm:col-span-3"
          >
            <option value="DISCORD">Discord Webhook</option>
            <option value="SLACK">Slack Webhook</option>
            <option value="NTFY">ntfy.sh Topic</option>
            <option value="CUSTOM_WEBHOOK">Custom HTTPS</option>
          </select>
          <input
            type="text"
            required
            placeholder="Label (e.g. Deals Server)"
            value={channelLabel}
            onChange={(e) => setChannelLabel(e.target.value)}
            className="input sm:col-span-3"
          />
          <input
            type="text"
            required
            placeholder={
              channelType === 'NTFY'
                ? 'Topic name or https://ntfy.sh/...'
                : 'https://discord.com/api/webhooks/...'
            }
            value={channelTarget}
            onChange={(e) => setChannelTarget(e.target.value)}
            className="input font-mono text-xs sm:col-span-4"
          />
          <button type="submit" className="btn-primary sm:col-span-2">
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {channels.length > 0 && (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {ch.type}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{ch.label}</span>
                  <p className="mt-1 max-w-md truncate font-mono text-[11px] text-slate-500">
                    {ch.target}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => testChannel(ch.id)}
                    disabled={testingChannelId === ch.id}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {testingChannelId === ch.id ? 'Sending...' : 'Test'}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteChannel(ch.id)}
                    aria-label={`Delete ${ch.label}`}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Real Personal Developer API Keys */}
      <section className="surface-card space-y-5 p-6">
        <div className="flex items-center gap-2">
          <Key className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Developer API Keys
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Authenticate scripts against <code className="font-mono">/api/user/products</code> using{' '}
              <code className="font-mono">Authorization: Bearer pp_live_...</code> (stored as SHA-256 hash).
            </p>
          </div>
        </div>

        <form onSubmit={createApiKey} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            required
            placeholder="Key label (e.g. Raycast / Home Assistant)"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="input flex-1"
          />
          <button type="submit" className="btn-primary shrink-0">
            <Plus className="h-4 w-4" />
            Generate Key
          </button>
        </form>

        {revealedKey && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/50">
            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              Copy your new API key now — it is hashed and never displayed again:
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs text-emerald-400">
                {revealedKey}
              </code>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(revealedKey);
                  toast('API key copied.', 'success');
                }}
                className="btn-secondary px-3 py-2 text-xs"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>
          </div>
        )}

        {apiKeys.length > 0 && (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {apiKeys.map((k) => (
              <div key={k.id} className="flex items-center justify-between px-4 py-3 text-xs">
                <div>
                  <span className="font-bold text-slate-900 dark:text-slate-100">{k.name}</span>
                  <span className="ml-2 font-mono text-slate-500">{k.keyPrefix}••••••••</span>
                </div>
                <button
                  type="button"
                  onClick={() => revokeApiKey(k.id)}
                  className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
