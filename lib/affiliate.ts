export function formatAffiliateUrl(rawUrl: string, domain?: string): string {
  try {
    const urlObj = new URL(rawUrl);
    const host = domain || urlObj.hostname.toLowerCase();

    // Amazon India Affiliate Tagging
    if (host.includes('amazon.')) {
      const amazonTag = process.env.NEXT_PUBLIC_AMAZON_AFFILIATE_TAG || 'pricepulse-21';
      urlObj.searchParams.set('tag', amazonTag);
      return urlObj.toString();
    }

    // Flipkart Affiliate ID Tagging
    if (host.includes('flipkart.com')) {
      const flipkartAffId = process.env.NEXT_PUBLIC_FLIPKART_AFFILIATE_ID || 'pricepulse';
      urlObj.searchParams.set('affid', flipkartAffId);
      return urlObj.toString();
    }

    return rawUrl;
  } catch {
    return rawUrl;
  }
}
