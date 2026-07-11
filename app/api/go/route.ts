import { NextResponse } from 'next/server';
import { formatAffiliateUrl } from '@/lib/affiliate';

export async function GET(request: Request) {
  const urlObj = new URL(request.url);
  const rawTarget = urlObj.searchParams.get('url');
  const query = urlObj.searchParams.get('q');
  const domain = urlObj.searchParams.get('store') || undefined;

  // Guaranteed nationwide in-stock buy page routing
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

  if (query && domain === 'croma.com') {
    const searchUrl = `https://www.croma.com/search/?q=${encodeURIComponent(query)}`;
    return NextResponse.redirect(searchUrl);
  }

  if (query) {
    const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
    const fallbackUrl = `https://www.amazon.in/s?k=${encodeURIComponent(query)}&tag=${amazonTag}`;
    return NextResponse.redirect(fallbackUrl);
  }

  if (!rawTarget) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // If rawTarget is an Amazon URL and no query was passed, extract keywords from slug to avoid dead ASIN 404s
  if ((domain === 'amazon.in' || rawTarget.includes('amazon.')) && !query) {
    const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
    try {
      const parsedUrl = new URL(rawTarget);
      const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
      const slug = pathParts[0] && pathParts[0] !== 'dp' && pathParts[0] !== 'gp'
        ? pathParts[0].replace(/[-_]/g, ' ')
        : null;

      if (slug && slug.length > 3) {
        const smartSearchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(slug)}&tag=${amazonTag}`;
        return NextResponse.redirect(smartSearchUrl);
      }
    } catch {
      // Fall through to standard formatAffiliateUrl
    }
  }

  try {
    const affiliateUrl = formatAffiliateUrl(rawTarget, domain);
    return NextResponse.redirect(affiliateUrl);
  } catch {
    return NextResponse.redirect(rawTarget);
  }
}
