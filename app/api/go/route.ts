import { NextResponse } from 'next/server';
import { formatAffiliateUrl } from '@/lib/affiliate';
import { detectPlatform } from '@/lib/platform';

export async function GET(request: Request) {
  const urlObj = new URL(request.url);
  const rawTarget = urlObj.searchParams.get('url');
  const query = urlObj.searchParams.get('q');
  const domain = urlObj.searchParams.get('store') || undefined;

  if (query && domain === 'amazon.in') {
    const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
    return NextResponse.redirect(
      `https://www.amazon.in/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(amazonTag)}`
    );
  }

  if (query && domain === 'flipkart.com') {
    const flipkartAffId = process.env.NEXT_PUBLIC_FLIPKART_AFFILIATE_ID || 'pricepulse';
    return NextResponse.redirect(
      `https://www.flipkart.com/search?q=${encodeURIComponent(query)}&affid=${encodeURIComponent(flipkartAffId)}`
    );
  }

  if (query && domain === 'croma.com') {
    return NextResponse.redirect(`https://www.croma.com/searchB/?q=${encodeURIComponent(query)}:relevance`);
  }

  if (query && domain === 'reliancedigital.in') {
    return NextResponse.redirect(`https://www.reliancedigital.in/search?q=${encodeURIComponent(query)}`);
  }

  if (query) {
    const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
    return NextResponse.redirect(
      `https://www.amazon.in/s?k=${encodeURIComponent(query)}&tag=${encodeURIComponent(amazonTag)}`
    );
  }

  if (!rawTarget) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Strict open-redirect prevention: only allow supported HTTPS store targets
  const platform = detectPlatform(rawTarget);
  if (!platform) {
    return NextResponse.json({ error: 'Untrusted redirect target' }, { status: 400 });
  }

  try {
    const parsed = new URL(rawTarget);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return NextResponse.json({ error: 'Invalid protocol' }, { status: 400 });
    }
    const affiliateUrl = formatAffiliateUrl(rawTarget, domain);
    return NextResponse.redirect(affiliateUrl);
  } catch {
    return NextResponse.redirect(new URL('/', request.url));
  }
}
