# PricePulse

PricePulse is a multi-platform price tracker website with:

- User signup/login (JWT cookie session)
- Tracked products per user
- Periodic scrape queue (BullMQ + Redis)
- Price history charts
- Alert thresholds (target price and percentage drop)
- Notification persistence + email/push delivery hooks

Supported stores:

- Amazon
- Flipkart
- Croma
- Official brand stores (Apple, Samsung, Nike)

## Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Prisma + PostgreSQL
- BullMQ + Redis
- Cheerio scrapers with platform adapters

## Project Structure

- [app](app): pages and API routes
- [components](components): UI components
- [lib](lib): auth, Prisma, queue, validation, platform utilities
- [prisma/schema.prisma](prisma/schema.prisma): database schema
- [src/scraper](src/scraper): scraper abstraction + adapters
- [src/queue](src/queue): scheduler/worker
- [src/notifications](src/notifications): notification logic

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Copy environment file:

```bash
cp .env.example .env
```

3. Start PostgreSQL database (Redis is 100% Optional - Free Database Cron mode is enabled by default):

```bash
docker compose up -d postgres
```

4. Push Prisma schema and generate client:

```bash
npm run prisma:push
npm run prisma:generate
```

5. Run the web app (100% Free - no paid proxies or Redis required):

```bash
npm run dev
```

6. (Optional) If running standalone worker with Redis:

```bash
npm run worker
```

Web app URL: `http://localhost:3000`

## Key API Routes

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET, POST /api/user/products`
- `GET, PATCH, DELETE /api/user/products/:id`
- `GET, PATCH /api/user/settings`
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
- `POST /api/scrape/trigger` (admin)

## Build and Lint

```bash
npm run lint
npm run build
```

## Deployment

- Deploy web app on Vercel or container platform.
- Deploy worker as separate service/container with shared DB + Redis.
- Configure production environment variables from [.env.example](.env.example).

### Vercel Production (Real Working Setup)

PricePulse supports two production modes on Vercel:

1. `Vercel Cron mode` (no persistent worker required)
2. `Queue worker mode` (recommended for heavier load)

#### 1) Vercel Cron mode

- Use managed Postgres (`DATABASE_URL`).
- Set `CRON_SECRET` in Vercel project env.
- Keep [vercel.json](vercel.json) committed (already configured).
- Do not set `REDIS_HOST`/`REDIS_PORT` if you want pure serverless mode.

How it works:

- Vercel Cron calls `/api/cron/price-check` every 15 minutes.
- Endpoint processes due products in batches (`SCRAPE_BATCH_SIZE`) with per-product timeout/retry guards.
- New products are scraped immediately after add when queue is not configured.
- Each cron run is logged to `CronRunLog` for monitoring.

#### 2) Queue worker mode

- Configure Redis (`REDIS_HOST`, `REDIS_PORT`, optional password/tls).
- Run `npm run worker` in a separate long-running service (Railway/Fly/Render).
- Vercel handles UI/API; worker handles background scraping via BullMQ.

#### Required Vercel env vars

- `DATABASE_URL`
- `JWT_SECRET`
- `NEXT_PUBLIC_APP_URL` (your production domain)
- `CRON_SECRET`

Optional:

- `RESEND_API_KEY`
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
- `SCRAPER_PROXY_URL`
- `SCRAPE_BATCH_SIZE`, `SCRAPE_CHECK_INTERVAL_HOURS`
- `SCRAPE_TIMEOUT_MS`, `SCRAPE_RETRIES`
- `NOTIFICATION_DEDUP_MINUTES`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_TLS` (for worker mode)

#### Admin Monitoring

- Admin users can open `/admin` to inspect:
- recent cron runs (status, processed, success/fail, duration)
- recent scrape failures with domain/product/error details
- 24h scrape volume and failure count

#### Post-deploy database step

Run once against production DB:

```bash
npx prisma db push
npx prisma generate
```

Detailed architecture and roadmap are in [docs/BUILD_DOCUMENT.md](docs/BUILD_DOCUMENT.md).
