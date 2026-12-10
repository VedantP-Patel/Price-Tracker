import nodemailer from 'nodemailer';
import { NotificationChannel, Product, TrackedItem, User } from '@prisma/client';
import { Resend } from 'resend';
import * as webpush from 'web-push';
import { prisma } from '@/lib/prisma';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
let pushConfigured = false;

const vapidPublic = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
if (vapidPublic && process.env.VAPID_PRIVATE_KEY) {
  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:support@pricepulse.app',
      vapidPublic,
      process.env.VAPID_PRIVATE_KEY
    );
    pushConfigured = true;
  } catch {
    pushConfigured = false;
    console.warn('Web push disabled: invalid VAPID configuration.');
  }
}

const NOTIFICATION_COOLDOWN_HOURS = Number(process.env.NOTIFICATION_COOLDOWN_HOURS || 12);
const NOTIFICATION_DEDUP_MINUTES = Number(process.env.NOTIFICATION_DEDUP_MINUTES || 90);

function getSmtpTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendTelegramMessage(chatId: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || !chatId) return false;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
    }),
  });
  return res.ok;
}

export async function dispatchChannelAlert(
  channel: Pick<NotificationChannel, 'type' | 'target' | 'label'>,
  payload: { title: string; message: string; url: string; price?: number }
): Promise<boolean> {
  if (channel.type === 'DISCORD') {
    const res = await fetch(channel.target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [
          {
            title: payload.title,
            description: payload.message,
            url: payload.url,
            color: 0x10b981,
            footer: { text: 'PricePulse Automated Alerts' },
          },
        ],
      }),
    });
    return res.ok;
  }

  if (channel.type === 'SLACK') {
    const res = await fetch(channel.target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `*${payload.title}*\n${payload.message}\n<${payload.url}|View Store Listing>`,
      }),
    });
    return res.ok;
  }

  if (channel.type === 'NTFY') {
    const targetUrl = channel.target.startsWith('http')
      ? channel.target
      : `https://ntfy.sh/${encodeURIComponent(channel.target)}`;
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        Title: payload.title,
        Click: payload.url,
        Tags: 'chart_with_downwards_trend,moneybag',
      },
      body: payload.message,
    });
    return res.ok;
  }

  if (channel.type === 'TELEGRAM') {
    return sendTelegramMessage(
      channel.target,
      `<b>${payload.title}</b>\n${payload.message}\n<a href="${payload.url}">View Listing</a>`
    );
  }

  if (channel.type === 'CUSTOM_WEBHOOK') {
    const res = await fetch(channel.target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  return false;
}

export class NotificationService {
  async evaluateAndNotify(
    productId: string,
    newPrice: number,
    previousLivePrice: number | null = null
  ): Promise<void> {
    const trackedItems = await prisma.trackedItem.findMany({
      where: {
        productId,
        isActive: true,
      },
      include: {
        user: {
          include: {
            notificationChannels: {
              where: { isEnabled: true },
            },
          },
        },
        product: true,
      },
    });

    const now = new Date();

    for (const item of trackedItems) {
      if (item.lastNotifiedAt) {
        const hoursSinceLastNotification =
          (now.getTime() - item.lastNotifiedAt.getTime()) / (1000 * 60 * 60);
        // Bypass cooldown only if price dropped even further (>= 5% below last notified price)
        const furtherSignificantDrop =
          item.lastNotifiedPrice && newPrice <= Number(item.lastNotifiedPrice) * 0.95;

        if (hoursSinceLastNotification < NOTIFICATION_COOLDOWN_HOURS && !furtherSignificantDrop) {
          continue;
        }
      }

      let shouldNotify = false;
      let alertReason = '';

      if (item.targetPrice && newPrice <= Number(item.targetPrice)) {
        shouldNotify = true;
        alertReason = `Price dropped to ₹${newPrice.toLocaleString('en-IN')}, reaching your target of ₹${Number(item.targetPrice).toLocaleString('en-IN')}.`;
      }

      if (!shouldNotify && item.thresholdPercentDrop) {
        const referencePrice = item.lastNotifiedPrice
          ? Number(item.lastNotifiedPrice)
          : previousLivePrice ||
            (item.product.originalPrice ? Number(item.product.originalPrice) : null);

        if (referencePrice && referencePrice > newPrice) {
          const percentageDrop = ((referencePrice - newPrice) / referencePrice) * 100;
          if (percentageDrop >= Number(item.thresholdPercentDrop)) {
            shouldNotify = true;
            alertReason = `Price dropped by ${percentageDrop.toFixed(1)}% to ₹${newPrice.toLocaleString('en-IN')} (from ₹${referencePrice.toLocaleString('en-IN')}).`;
          }
        }
      }

      if (!shouldNotify && item.notifyOnAnyDrop) {
        const referencePrice = item.lastNotifiedPrice
          ? Number(item.lastNotifiedPrice)
          : previousLivePrice;

        if (referencePrice && newPrice < referencePrice) {
          const dropAmt = referencePrice - newPrice;
          shouldNotify = true;
          alertReason = `Price dropped by ₹${dropAmt.toLocaleString('en-IN')} to ₹${newPrice.toLocaleString('en-IN')} (was ₹${referencePrice.toLocaleString('en-IN')}).`;
        }
      }

      if (!shouldNotify) continue;

      const dedupWindowStart = new Date(now.getTime() - NOTIFICATION_DEDUP_MINUTES * 60 * 1000);
      const duplicate = await prisma.notification.findFirst({
        where: {
          userId: item.userId,
          productId: item.productId,
          type: 'price_drop',
          message: alertReason,
          createdAt: { gte: dedupWindowStart },
        },
        select: { id: true },
      });

      if (duplicate) continue;

      await prisma.notification.create({
        data: {
          userId: item.userId,
          productId: item.productId,
          type: 'price_drop',
          title: `Price drop: ${item.product.title.slice(0, 60)}`,
          message: alertReason,
        },
      });

      await this.sendNotifications(item, newPrice, alertReason);

      await prisma.trackedItem.update({
        where: { id: item.id },
        data: {
          lastNotifiedAt: now,
          lastNotifiedPrice: newPrice,
        },
      });
    }
  }

  private async sendNotifications(
    item: TrackedItem & {
      user: User & { notificationChannels: NotificationChannel[] };
      product: Product;
    },
    newPrice: number,
    reason: string
  ): Promise<void> {
    const { user, product } = item;

    // 1. Free Email Delivery (Resend OR Free SMTP via Nodemailer)
    if (item.notifyEmail && user.emailNotify && user.email) {
      const subject = `Price Alert: ${product.title.substring(0, 50)} is now ₹${newPrice.toLocaleString('en-IN')}`;
      const html = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="margin: 0 0 12px; color: #0f172a;">Price Drop Alert</h2>
          <p style="color: #475569; margin: 0 0 16px;">${reason}</p>
          <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
            <strong style="color: #0f172a; display: block; margin-bottom: 6px;">${product.title}</strong>
            <span style="font-size: 24px; font-weight: 800; color: #059669;">₹${newPrice.toLocaleString('en-IN')}</span>
          </div>
          <a href="${product.url}" style="display: inline-block; background: #0f172a; color: #ffffff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 600;">View on ${product.domain}</a>
        </div>
      `;

      if (resend) {
        await resend.emails
          .send({
            from: process.env.EMAIL_FROM || 'PricePulse Alerts <alerts@pricepulse.app>',
            to: user.email,
            subject,
            html,
          })
          .catch((err) => console.error(`Resend email error for ${user.email}:`, err));
      } else {
        const smtp = getSmtpTransport();
        if (smtp) {
          await smtp
            .sendMail({
              from: process.env.SMTP_FROM || process.env.SMTP_USER,
              to: user.email,
              subject,
              html,
            })
            .catch((err) => console.error(`SMTP email error for ${user.email}:`, err));
        }
      }
    }

    // 2. Web Push (VAPID)
    if (item.notifyPush && user.pushNotify && pushConfigured) {
      const subscriptions = await prisma.pushSubscription.findMany({
        where: { userId: user.id },
      });

      const payload = JSON.stringify({
        title: 'PricePulse Alert',
        body: `${product.title.substring(0, 50)} — ₹${newPrice.toLocaleString('en-IN')}`,
        url: `/products/${item.id}`,
      });

      for (const sub of subscriptions) {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          );
        } catch (err: unknown) {
          const statusCode = (err as { statusCode?: number })?.statusCode;
          if (statusCode === 410 || statusCode === 404) {
            await prisma.pushSubscription.delete({ where: { id: sub.id } }).catch(() => null);
          }
        }
      }
    }

    // 3. Free Unlimited Telegram Bot (if bound)
    if (user.telegramChatId) {
      await sendTelegramMessage(
        user.telegramChatId,
        `<b>Price Drop Alert</b>\n${product.title}\n<b>₹${newPrice.toLocaleString('en-IN')}</b>\n${reason}\n<a href="${product.url}">Open Store Listing</a>`
      ).catch(() => null);
    }

    // 4. Free ntfy.sh Personal Topic (if set)
    if (user.ntfyTopic) {
      await dispatchChannelAlert(
        { type: 'NTFY', target: user.ntfyTopic, label: 'Personal ntfy' },
        {
          title: `Drop: ${product.title.slice(0, 48)}`,
          message: reason,
          url: product.url,
          price: newPrice,
        }
      ).catch(() => null);
    }

    // 5. User-Configured Discord / Slack / Webhook Channels
    for (const channel of user.notificationChannels) {
      await dispatchChannelAlert(channel, {
        title: `Price Drop: ${product.title.slice(0, 60)}`,
        message: reason,
        url: product.url,
        price: newPrice,
      }).catch(() => null);
    }
  }
}
