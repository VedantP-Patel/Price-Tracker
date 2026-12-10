# Changelog

All notable changes to **PricePulse** are documented in this file.

## [2.0.0] — 2026-12-10

### Added
- **Python 3.11+ FastAPI Scraper & Analytics Microservice** (`services/scraper-py`) powered by `curl_cffi` TLS fingerprint impersonation, `selectolax.lexbor`, embedded hydration JSON extractors, recursive `@graph` JSON-LD parsing, Reliance Digital adapter, and statistical price intelligence (`EWMA`, `Z-score`, `percentile rank`, `volatility`).
- **Free 15-Minute Cron Triggers**: GitHub Actions workflow (`.github/workflows/price-check-cron.yml`) and Cloudflare Worker template (`cloudflare/cron-worker.ts`).
- **Free Unlimited Notification Channels**:
  - Telegram Bot linking (`/api/telegram/webhook`)
  - Persisted Discord, Slack, `ntfy.sh`, and custom HTTPS webhook channels (`/api/user/channels`, `/api/user/channels/test`)
  - Browser Web Push Service Worker (`public/sw.js` + `/api/push/subscribe`)
  - Free SMTP email fallback via `nodemailer` alongside Resend
- **Real Developer API Keys**: SHA-256 hashed `pp_live_...` tokens (`/api/user/api-keys`) accepted via `Authorization: Bearer ...`.
- **Password Reset Flow**: `/forgot-password`, `/reset-password`, and matching API routes.
- **On-Demand Price Refresh**: `POST /api/user/products/[id]/refresh` with 5-minute per-product cooldown.
- **Notification Center Popover & Read-All**: Interactive `NotificationBell` + `/api/notifications/read-all`.
- **Automated Test Suites**: Vitest (`tests/ts/`) and Pytest (`services/scraper-py/tests/`).

### Changed / Upgraded
- Upgraded web stack to **Next.js 16.5.1 (Turbopack)**, **React 19.3.1**, **Tailwind CSS v4.3.5**, and **ESLint 9** flat config.
- Redesigned UI with adaptive Light/Dark mode (`next-themes`), `Plus Jakarta Sans` + `JetBrains Mono`, `tabular-nums`, range/target-line `PriceChart`, `PriceHistoryTable`, accessible toast/confirmation dialogs, and unified `Navbar`/`Footer` across every route.
- Deduplicated `PriceHistory` persistence (only records on price/availability change or 24h heartbeat) and unified BullMQ worker logic onto `scrapeAndPersistProduct()`.
- Fixed `Dockerfile` to build and serve Next.js `output: 'standalone'` in production and added `scraper` service to `docker-compose.yml`.

### Fixed & Hardened
- Eliminated RSC `passwordHash` leak by projecting a strict `SessionUser` DTO in `lib/auth.ts`.
- Fixed `/api/go` open redirect and `.endsWith()` SSRF domain bypass (`evil-amazon.in`).
- Added cryptographic `state` cookie verification to Google OAuth and sliding-window rate limiting to auth, product creation, and live deal verification.
- Fixed `AddProductForm` / `createProductSchema` field mismatches, bookmarklet `?addUrl=` handling, `previousPrice` delta math, `getAiPricePrediction` baseline behavior, and CSV formula injection.
- Replaced hardcoded/mocked deal verification, variant multipliers, fake API keys, and native `alert()`/`confirm()` popups with real backed features.
