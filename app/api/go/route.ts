import { NextResponse } from 'next/server';
import { formatAffiliateUrl } from '@/lib/affiliate';

export async function GET(request: Request) {
  const urlObj = new URL(request.url);
  const rawTarget = urlObj.searchParams.get('url');
  const query = urlObj.searchParams.get('q');
  const domain = urlObj.searchParams.get('store') || undefined;

  // If a smart search query is passed for guaranteed nationwide in-stock buy page
  if (query && domain === 'amazon.in') {
    const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
    const searchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(query)}&tag=${amazonTag}`;
    return NextResponse.redirect(searchUrl);
  }

  if (query && domain === 'flipkart.com') {
    const flipkartAffId = process.env.NEXT_PUBLIC_FLIPKART_AFFILIATE_ID || 'pricepulse';
    const searchUrl = `https://www.flipkart.com/search?q=${encodeURIComponent(query)}&affid=${flipkartAffId}`;
    return NextResponse.redirect(searchUrl);
  }

  if (!rawTarget) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  try {
    const affiliateUrl = formatAffiliateUrl(rawTarget, domain);
    return NextResponse.redirect(affiliateUrl);
  } catch {
    return NextResponse.redirect(rawTarget);
  }
}
