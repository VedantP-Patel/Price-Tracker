/**
 * Optional Free Cloudflare Worker Cron Trigger (100,000 requests/day free).
 * Deploy with: npx wrangler deploy
 * Set secrets: npx wrangler secret put APP_URL && npx wrangler secret put CRON_SECRET
 */
export interface Env {
  APP_URL: string;
  CRON_SECRET: string;
}

const worker = {
  async scheduled(_event: unknown, env: Env): Promise<void> {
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
