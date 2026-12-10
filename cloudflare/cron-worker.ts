/**
 * Free Cloudflare Worker Cron & Keep-Alive Trigger (100,000 requests/day free).
 *
 * 1. Pings SCRAPER_HEALTH_URL (if set) every 10 minutes so free Render/Koyeb Python containers never sleep.
 * 2. Triggers APP_URL/api/cron/price-check with Bearer CRON_SECRET.
 *
 * Deploy:
 *   cd cloudflare
 *   npx wrangler login
 *   npx wrangler secret put APP_URL
 *   npx wrangler secret put CRON_SECRET
 *   npx wrangler secret put SCRAPER_HEALTH_URL   # optional, e.g. https://pricepulse-scraper.onrender.com/health
 *   npx wrangler deploy
 */
export interface Env {
  APP_URL: string;
  CRON_SECRET: string;
  SCRAPER_HEALTH_URL?: string;
}

const worker = {
  async scheduled(_event: unknown, env: Env): Promise<void> {
    if (env.SCRAPER_HEALTH_URL) {
      await fetch(env.SCRAPER_HEALTH_URL, { method: 'GET' }).catch(() => null);
    }

    const endpoint = `${env.APP_URL.replace(/\/$/, '')}/api/cron/price-check`;
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.CRON_SECRET}`,
      },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`PricePulse cron failed (${res.status}): ${body}`);
    }
  },
};

export default worker;
