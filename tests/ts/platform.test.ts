import { describe, expect, it } from 'vitest';
import { detectPlatform, isDomainMatch, isPrivateOrLocalHost, normalizeProductUrl } from '@/lib/platform';

describe('platform domain & SSRF guards', () => {
  it('enforces exact subdomain boundaries (blocks evil-amazon.in)', () => {
    expect(isDomainMatch('www.amazon.in', 'amazon.in')).toBe(true);
    expect(isDomainMatch('amazon.in', 'amazon.in')).toBe(true);
    expect(isDomainMatch('evil-amazon.in', 'amazon.in')).toBe(false);
    expect(isDomainMatch('flipkart.com.attacker.org', 'flipkart.com')).toBe(false);
  });

  it('detects supported stores and rejects unsupported or non-http protocols', () => {
    expect(detectPlatform('https://www.amazon.in/dp/B09XS7JWHH')).toBe('amazon');
    expect(detectPlatform('https://www.flipkart.com/item/p/itm123')).toBe('flipkart');
    expect(detectPlatform('https://www.croma.com/tv/p/123')).toBe('croma');
    expect(detectPlatform('https://www.reliancedigital.in/phone/p/456')).toBe('reliancedigital');
    expect(detectPlatform('https://www.apple.com/in/iphone')).toBe('official');
    expect(detectPlatform('javascript:alert(1)')).toBeNull();
    expect(detectPlatform('https://evil-amazon.in/dp/B09XS7JWHH')).toBeNull();
  });

  it('identifies private and loopback hosts', () => {
    expect(isPrivateOrLocalHost('127.0.0.1')).toBe(true);
    expect(isPrivateOrLocalHost('169.254.169.254')).toBe(true);
    expect(isPrivateOrLocalHost('10.0.0.1')).toBe(true);
    expect(isPrivateOrLocalHost('192.168.1.5')).toBe(true);
    expect(isPrivateOrLocalHost('localhost')).toBe(true);
    expect(isPrivateOrLocalHost('discord.com')).toBe(false);
  });

  it('canonicalizes Amazon URLs to /dp/<ASIN> and strips tracking params', () => {
    expect(
      normalizeProductUrl(
        'https://www.amazon.in/Sony-Headphones/dp/b09xs7jwhh/ref=sr_1_1?utm_source=x&tag=abc#reviews'
      )
    ).toBe('https://www.amazon.in/dp/B09XS7JWHH');

    expect(
      normalizeProductUrl('https://www.flipkart.com/iphone/p/itm1?pid=MOB123&utm_medium=cpc')
    ).toBe('https://www.flipkart.com/iphone/p/itm1?pid=MOB123');
  });
});
