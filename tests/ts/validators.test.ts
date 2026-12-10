import { describe, expect, it } from 'vitest';
import { channelSchema, createProductSchema, userSettingsSchema } from '@/lib/validators';

describe('validators', () => {
  it('accepts createProductSchema without targetPrice (null/undefined) and both drop percent keys', () => {
    const resNull = createProductSchema.safeParse({
      url: 'https://www.amazon.in/dp/B09XS7JWHH',
      targetPrice: null,
      thresholdPercentDrop: null,
    });
    expect(resNull.success).toBe(true);

    const resDrop = createProductSchema.safeParse({
      url: 'https://www.flipkart.com/item/p/1?pid=123',
      thresholdPercentDrop: 15,
    });
    expect(resDrop.success).toBe(true);
  });

  it('rejects private/http webhooks in channelSchema', () => {
    expect(
      channelSchema.safeParse({
        type: 'DISCORD',
        label: 'Test',
        target: 'http://127.0.0.1:8080/hook',
      }).success
    ).toBe(false);

    expect(
      channelSchema.safeParse({
        type: 'DISCORD',
        label: 'Server Alerts',
        target: 'https://discord.com/api/webhooks/123/abc',
      }).success
    ).toBe(true);
  });

  it('validates userSettingsSchema with phone, ntfyTopic, and isWishlistPublic', () => {
    expect(
      userSettingsSchema.safeParse({
        emailNotify: true,
        pushNotify: false,
        isWishlistPublic: true,
        ntfyTopic: 'pricepulse_vedant-1',
        phone: '9876543210',
      }).success
    ).toBe(true);
  });
});
