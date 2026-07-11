# PricePulse Build Document (Production Plan)

## 1) System Design and Architecture

PricePulse is split into four runtime layers:

1. Web app/API layer (Next.js App Router + API routes).
2. Data layer (PostgreSQL via Prisma).
3. Queue/worker layer (BullMQ + Redis) for asynchronous scraping and notifications.
4. Scraping adapters (platform-specific parsers behind a shared abstraction).

High-level flow:

```mermaid
flowchart LR
  U[User Browser] --> W[Next.js UI]
  W --> A[API Routes]
  A --> DB[(PostgreSQL)]
  A --> Q[(Redis / BullMQ)]
  Q --> WK[Scraper Worker]
  WK --> S1[Amazon Adapter]
  WK --> S2[Flipkart Adapter]
  WK --> S3[Croma Adapter]
  WK --> S4[Brand Store Adapter]
  WK --> DB
  WK --> N[Notification Service]
  N --> E[Email Provider]
  N --> P[Web Push]
```

Core design rules:

- Keep parser logic isolated per platform to reduce blast radius of selector drift.
- Write every successful scrape to `PriceHistory`; never overwrite history.
- Make scrape + notify asynchronous via queue to keep API latency low.
- Log every scrape attempt in `ScrapeJobLog` for observability and retries.
- Use idempotent jobs where possible (`productId` + time window dedupe).

## 2) Database Schema (Prisma)

Current schema is defined in [prisma/schema.prisma](../prisma/schema.prisma).

Primary entities:

- `User`: account + notification preferences.
- `Product`: canonical product URL/entity with current state.
- `TrackedItem`: user-product relation with alert thresholds.
- `PriceHistory`: immutable time-series prices.
- `ScrapeJobLog`: job outcomes and errors.
- `PushSubscription`: optional web push endpoints.

Recommended production constraints:

- Keep `Product.normalizedUrl` unique.
- Keep `TrackedItem` unique on (`userId`, `productId`).
- Index time-series reads on (`productId`, `scrapedAt desc`).

## 3) API Specification (REST)

All routes are prefixed with `/api`.

Auth:

- `POST /auth/[...nextauth]`: NextAuth handler.

Products:

- `GET /user/products`: list tracked items for current user.
- `POST /user/products`: add product URL + threshold.
- `GET /user/products/:id`: product detail + recent history.
- `PATCH /user/products/:id`: update threshold and active state.
- `DELETE /user/products/:id`: remove tracking item.

Settings:

- `GET /user/settings`: fetch user preference settings.
- `PATCH /user/settings`: update email/push/check frequency.

Notifications:

- `GET /notifications`: list user notifications.
- `PATCH /notifications/:id/read`: mark one as read.

Admin/ops:

- `POST /scrape/trigger`: manually enqueue a product or batch.

Example request body for `POST /user/products`:

```json
{
  "url": "https://www.amazon.in/dp/B0XXXXXXX",
  "targetPrice": 49999,
  "targetDropPercent": 10
}
```

Validation rules:

- URL must match a supported domain.
- At least one alert condition should exist (`targetPrice` or `targetDropPercent`).
- Normalize URL before persistence to avoid duplicate tracking entries.

## 4) Frontend Page Breakdown and Component Tree

Pages:

- `/`: landing page.
- `/login`: sign-in.
- `/dashboard`: tracked product grid (protected).
- `/products/[id]`: product detail and chart.
- `/settings`: preference and notification settings.

Suggested component tree:

```text
AppLayout
├── TopNav
│   ├── UserMenu
│   └── NotificationBell
├── DashboardPage
│   ├── AddProductModal
│   ├── ProductGrid
│   │   └── ProductCard
│   └── EmptyState
├── ProductDetailsPage
│   ├── ProductHeader
│   ├── PriceStats
│   ├── PriceChart
│   ├── TargetPriceForm
│   └── HistoryTable
└── SettingsPage
    ├── NotificationPrefsForm
    └── AccountActions
```

State:

- Use TanStack Query for API state.
- Use optimistic update for thresholds and notification read status.

## 5) Scraper Service Design

Current base and adapters:

- [src/scraper/base.scraper.ts](../src/scraper/base.scraper.ts)
- [src/scraper/adapters/amazon.scraper.ts](../src/scraper/adapters/amazon.scraper.ts)
- [src/scraper/adapters/flipkart.scraper.ts](../src/scraper/adapters/flipkart.scraper.ts)
- [src/scraper/adapters/croma.scraper.ts](../src/scraper/adapters/croma.scraper.ts)
- [src/scraper/adapters/brand-store.scraper.ts](../src/scraper/adapters/brand-store.scraper.ts)

Strategy:

1. Fetch page HTML with rotating headers and optional proxy.
2. Parse JSON-LD first for resilient metadata extraction.
3. Apply platform-specific selector cascade.
4. Return normalized `ScrapedProductData`.
5. Persist + compare + notify.

Reliability features:

- Retry with exponential backoff.
- Capture status in `ScrapeJobLog`.
- Escalate to headless browser for difficult pages.

## 6) Scheduling and Queue

Queue implementation lives in [src/queue/price-check.worker.ts](../src/queue/price-check.worker.ts).

Recommended schedules:

- Master scheduler every 15 minutes: enqueue only products due for checks.
- Product check frequency default 6 hours (user configurable via `UserSettings`).

Queue policies:

- Worker concurrency: 2-5.
- Retries: max 3 with exponential backoff.
- Dead-letter handling: set product status to `error` after repeated failures.

## 7) Notification Workflow

Notification logic lives in [src/notifications/notification.service.ts](../src/notifications/notification.service.ts).

Flow:

1. Worker detects price change/threshold hit.
2. Create notification record.
3. Queue email push job.
4. Send transactional email (Resend/SES).
5. Optionally send web push notification.

Suggested anti-spam rule:

- 24-hour cooldown per tracked product (`lastNotifiedAt`) unless price drops significantly further.

## 8) Environment Variables and Configuration

Template file: [.env.example](../.env.example)

Core variables:

- `DATABASE_URL`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`, `REDIS_TLS`
- `NEXTAUTH_URL`, `NEXTAUTH_SECRET`
- `RESEND_API_KEY` (or SMTP alternatives)
- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
- `SCRAPER_PROXY_URL`, `SCRAPER_MAX_CONCURRENCY`

## 9) Deployment Guide

Container files:

- [Dockerfile](../Dockerfile)
- [docker-compose.yml](../docker-compose.yml)

Recommended production topology:

1. Deploy web app/API to Vercel.
2. Deploy worker service to Railway/Fly.io (separate from web app).
3. Use managed PostgreSQL (Supabase/Neon/Railway).
4. Use Upstash Redis for BullMQ queue.
5. Configure provider secrets via platform env settings.

CI/CD baseline:

- Run lint + tests + typecheck on PR.
- Run Prisma migrations before worker rollout.
- Roll back worker independently from web app if needed.

## 10) Ethical and Legal Scraping Guidelines

- Respect `robots.txt` and `crawl-delay` where available.
- Keep concurrency low and add randomized delays.
- Prefer official APIs when available.
- Do not scrape private/authenticated pages.
- Store only public pricing metadata needed for tracking.
- Provide a support contact for opt-out requests.
- Include account deletion flow to remove user data.

## Implementation Roadmap

1. Phase 1: Auth + product tracking CRUD + single-platform scrape path.
2. Phase 2: Multi-platform adapters + queue scheduling + retries.
3. Phase 3: Notifications + charted history + UX polish.
4. Phase 4: Cloud deployment + monitoring + incident playbook.
5. Phase 5: Extension/push enhancements + forecasting.
