import { NextResponse } from 'next/server';
import { detectPlatform } from '@/lib/platform';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { scrapeUrlPreview } from '@/lib/scrape-product';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`verify:${ip}`, 10, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many verification requests. Please wait a moment.' },
      { status: 429 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const url = body?.url as string | undefined;

    if (!url || !detectPlatform(url)) {
      return NextResponse.json(
        { success: false, error: 'A valid supported store URL is required.' },
        { status: 400 }
      );
    }

    const scraped = await scrapeUrlPreview(url, 15000);

    return NextResponse.json({
      success: true,
      dealId: body?.dealId,
      title: scraped.title,
      verifiedPrice: scraped.currentPrice,
      originalPrice: scraped.originalPrice ?? null,
      currency: scraped.currency,
      status: scraped.availability,
      engine: scraped.engine,
      verifiedTimestamp: new Date().toISOString(),
      message: `Live check (${scraped.engine}) confirmed ₹${scraped.currentPrice.toLocaleString('en-IN')} · ${scraped.availability}`,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Live verification could not reach store';
    return NextResponse.json(
      { success: false, error: msg },
      { status: 502 }
    );
  }
}
