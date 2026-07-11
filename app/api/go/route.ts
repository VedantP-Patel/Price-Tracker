import { NextResponse } from 'next/server';
import { formatAffiliateUrl } from '@/lib/affiliate';

export async function GET(request: Request) {
  const urlObj = new URL(request.url);
  const rawTarget = urlObj.searchParams.get('url');
  const domain = urlObj.searchParams.get('store') || undefined;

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
