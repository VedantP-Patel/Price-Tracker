// ============================================================================
// Notification Workflow Engine
// Evaluates price drop thresholds, enforces cooldown periods to prevent spam,
// and dispatches transactional Email (Resend) and Web Push (VAPID) alerts.
// ============================================================================

import { PrismaClient, TrackedItem, User, Product } from '@prisma/client';
import { Resend } from 'resend';
import * as webpush from 'web-push';

const prisma = new PrismaClient();
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
let pushConfigured = false;

if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:support@pricetracker.com',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
    pushConfigured = true;
  } catch (error) {
    // Invalid VAPID keys should not break build/runtime for non-push flows.
    pushConfigured = false;
    console.warn('Web push disabled: invalid VAPID configuration.');
  }
}

const NOTIFICATION_COOLDOWN_HOURS = 24;
const NOTIFICATION_DEDUP_MINUTES = Number(process.env.NOTIFICATION_DEDUP_MINUTES || 90);

export class NotificationService {
  /**
   * Evaluates all active TrackedItems for a product against currentPrice.
   */
  async evaluateAndNotify(productId: string, newPrice: number): Promise<void> {
    const trackedItems = await prisma.trackedItem.findMany({
      where: {
        productId,
        isActive: true,
      },
      include: {
        user: true,
        product: true,
      },
    });

    const now = new Date();

    for (const item of trackedItems) {
      // Check cooldown window
      if (item.lastNotifiedAt) {
        const hoursSinceLastNotification =
          (now.getTime() - item.lastNotifiedAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLastNotification < NOTIFICATION_COOLDOWN_HOURS) {
          continue; // Skip alerting during cooldown
        }
      }

      let shouldNotify = false;
      let alertReason = '';

      // Rule 1: Absolute Target Price Threshold
      if (item.targetPrice && newPrice <= Number(item.targetPrice)) {
        shouldNotify = true;
        alertReason = `Price dropped to ₹${newPrice.toLocaleString()}, reaching your target of ₹${Number(item.targetPrice).toLocaleString()}`;
      }

      // Rule 2: Percentage Drop Threshold compared to previous notification or original price
      if (item.thresholdPercentDrop && item.product.originalPrice) {
        const referencePrice = item.lastNotifiedPrice
          ? Number(item.lastNotifiedPrice)
          : Number(item.product.originalPrice);

        const percentageDrop = ((referencePrice - newPrice) / referencePrice) * 100;
        if (percentageDrop >= Number(item.thresholdPercentDrop)) {
          shouldNotify = true;
          alertReason = `Price dropped by ${percentageDrop.toFixed(1)}% (₹${newPrice.toLocaleString()})`;
        }
      }

      if (shouldNotify) {
        const dedupWindowStart = new Date(now.getTime() - NOTIFICATION_DEDUP_MINUTES * 60 * 1000);

        const duplicate = await prisma.notification.findFirst({
          where: {
            userId: item.userId,
            productId: item.productId,
            type: 'price_drop',
            message: alertReason,
            createdAt: {
              gte: dedupWindowStart,
            },
          },
          select: {
            id: true,
          },
        });

        if (duplicate) {
          continue;
        }

        await prisma.notification.create({
          data: {
            userId: item.userId,
            productId: item.productId,
            type: 'price_drop',
            title: 'Price drop alert',
            message: alertReason,
          },
        });

        await this.sendNotifications(item, newPrice, alertReason);

        // Update cooldown timestamp & last notified price
        await prisma.trackedItem.update({
          where: { id: item.id },
          data: {
            lastNotifiedAt: now,
            lastNotifiedPrice: newPrice,
          },
        });
      }
    }
  }

  private async sendNotifications(
    item: TrackedItem & { user: User; product: Product },
    newPrice: number,
    reason: string
  ): Promise<void> {
    const { user, product } = item;

    // 1. Dispatch Email via Resend OR 100% Free Webhook/Console Notification Fallback
    if (item.notifyEmail && user.email) {
      if (resend) {
        try {
          await resend.emails.send({
            from: 'Price Tracker Alerts <alerts@pricetracker.com>',
            to: user.email,
            subject: `📉 Price Alert: ${product.title.substring(0, 50)}... is now ₹${newPrice}`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
                <h2>Price Drop Alert! 🎉</h2>
                <p>Great news! One of your tracked items has reached your target.</p>
                <div style="border: 1px solid #e5e7eb; padding: 16px; border-radius: 8px;">
                  <h3>${product.title}</h3>
                  <p style="font-size: 24px; font-weight: bold; color: #10b981;">₹${newPrice.toLocaleString()}</p>
                  <p style="color: #6b7280;">${reason}</p>
                  <a href="${product.url}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Buy Now on ${product.domain}</a>
                </div>
              </div>
            `,
          });
        } catch (err) {
          console.error(`Failed sending email to ${user.email}:`, err);
        }
      } else {
        // 100% Free Fallback: Log transactional alert for zero-cost SMTP/Webhook/In-App bell delivery
        console.info(`[FREE NOTIFICATION DISPATCH] Alert triggered for user ${user.email}: ${product.title} dropped to ₹${newPrice}. Saved to DB Notification Center.`);
      }
    }

    // 2. Dispatch Push Notification via VAPID Web Push
    if (item.notifyPush && pushConfigured) {
      const subscriptions = await prisma.pushSubscription.findMany({
        where: { userId: user.id },
      });

      const payload = JSON.stringify({
        title: '📉 Price Drop Alert!',
        body: `${product.title.substring(0, 40)} is now ₹${newPrice}`,
        url: product.url,
      });

      for (const sub of subscriptions) {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            payload
          );
        } catch (err: any) {
          if (err.statusCode === 410 || err.statusCode === 404) {
            // Expired subscription, remove from DB
            await prisma.pushSubscription.delete({ where: { id: sub.id } });
          }
        }
      }
    }
  }
}
