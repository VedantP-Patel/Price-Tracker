# PricePulse v2.0 — Technical Build & Architecture Document

## 1) System Design and Polyglot Architecture

PricePulse v2.0 separates web/API orchestration from bot-sensitive HTTP scraping and quantitative trend computation across four layers:

1. **Web & API Layer**: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4.
2. **Data Layer**: PostgreSQL via Prisma ORM (`PriceHistory` deduplicated checkpoints).
3. **Python Scraper & Analytics Service (`services/scraper-py`)**: FastAPI + `curl_cffi` (Chrome/Safari TLS JA3/JA4 impersonation) + `selectolax.lexbor` (`LexborHTMLParser`) + statistical forecasting (`EWMA`, `Z-score`, `percentile rank`, `volatility`).
4. **Scheduling & Notification Layer**:
   - **Zero-Cost Cron Mode**: GitHub Actions (`*/15 * * * *`) or Cloudflare Workers Cron invoking `GET /api/cron/price-check` with `Authorization: Bearer $CRON_SECRET`.
   - **Optional Worker Mode**: BullMQ + Upstash/Redis (`npm run worker`) delegating directly to `scrapeAndPersistProduct()`.

```mermaid
flowchart LR
  U["Browser / API Client"] --> W["Next.js 16 UI + API"]
  C["GitHub Actions / CF Cron (15m)"] -->|Bearer CRON_SECRET| CR["/api/cron/price-check"]
  W --> DB[("PostgreSQL")]
  CR --> DB
  W --> PY["Python FastAPI (curl_cffi + selectolax)"]
  CR --> PY
  PY -.->|Fallback if unset| TS["TypeScript BaseScraper"]
  CR --> N["NotificationService"]
  N --> TG["Telegram Bot"]
  N --> WH["Discord / Slack / Webhook"]
  N --> NTFY["ntfy.sh"]
  N --> WP["Web Push (VAPID)"]
  N --> EM["Resend / SMTP Email"]
```

Core engineering principles:
- **Zero Duplicate Persistence Logic**: Both `POST /api/user/products`, `/api/cron/price-check`, `/api/user/products/[id]/refresh`, and `src/queue/price-check.worker.ts` execute through `scrapeAndPersistProduct()` in [lib/scrape-product.ts](../lib/scrape-product.ts).
- **Storage-Conscious History**: `PriceHistory` only appends a row when price or `availabilityStatus` changes, or when the latest record is older than 24 hours.
- **Strict Server-Client DTO Boundary**: `getSessionUser()` in [lib/auth.ts](../lib/auth.ts) selects only `{ id, email, name, role, avatarUrl, isWishlistPublic }` so `passwordHash` and reset/linking tokens never enter RSC payloads.

---

## 2) Database Schema (Prisma)

Defined in [prisma/schema.prisma](../prisma/schema.prisma):

| Model | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `User` | Account identity, global notification flags, `isWishlistPublic`, `telegramChatId`, `telegramLinkToken`, `ntfyTopic`, password reset tokens | `email` unique, `telegramLinkToken` unique, `passwordResetToken` unique |
| `NotificationChannel` | Per-user `DISCORD`, `SLACK`, `TELEGRAM`, `NTFY`, `CUSTOM_WEBHOOK` endpoints | Indexed on `(userId, isEnabled)` |
| `ApiKey` | Personal REST API keys (`pp_live_...`) stored as SHA-256 hashes | `keyHash` unique, indexed on `(userId)` |
| `Notification` | Persisted in-app alert history (`read` status) | Indexed on `(userId, createdAt desc)` |
| `PushSubscription` | Browser VAPID Web Push endpoints (`p256dh`, `auth`) | `endpoint` unique |
| `Product` | Canonicalized product state (`currentPrice`, `lowestPrice`, `highestPrice`, `aiAction`, `aiScore`, `aiReason`, `volatilityPct`) | `url` & `normalizedUrl` unique; indexed on `(domain, lastCheckedAt)` |
| `TrackedItem` | User-to-product subscription with `targetPrice`, `thresholdPercentDrop`, channel flags, and cooldown tracking | Unique on `(userId, productId)` |
| `PriceHistory` | Deduplicated price/availability time-series | Indexed on `(productId, scrapedAt desc)` |
| `ScrapeJobLog` | Per-scrape outcome (`SUCCESS`, `FAILED`, `BLOCKED`, `CAPTCHA`, `PAGE_NOT_FOUND`), duration, `parserVersion` | Indexed on `(productId, createdAt desc)` and `(status, createdAt)` |
| `CronRunLog` | Batch cron execution telemetry (`RUNNING`, `SUCCESS`, `PARTIAL_SUCCESS`, `FAILED`) | Indexed on `(startedAt desc)` |

---

## 3) REST API Specification

All endpoints are prefixed with `/api`. Protected user endpoints accept either the `pricepulse_session` HttpOnly JWT cookie or `Authorization: Bearer pp_live_<token>`.

### Authentication
- `POST /api/auth/signup` — Rate-limited registration (10 req / 15 min per IP), bcrypt cost 12, sets HttpOnly JWT cookie.
- `POST /api/auth/login` — Rate-limited sign-in (15 req / 15 min per IP).
- `POST /api/auth/logout` — Clears session cookie.
- `GET /api/auth/google` & `GET /api/auth/google/callback` — Google OAuth 2.0 with cryptographic `state` nonce cookie (CSRF protection).
- `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Generates SHA-256 reset token (30 min TTL) and sends via Resend/SMTP when configured.

### Tracked Products
- `GET /api/user/products` — Lists tracked items with serialized numbers and computed `previousPrice` (distinct prior checkpoint).
- `POST /api/user/products` — Validates `url`, optional nullable `targetPrice` and `thresholdPercentDrop` (or `targetDropPercent`), checks `detectPlatform()`, canonicalizes URL, upserts `Product` & `TrackedItem`, and triggers initial scrape.
- `GET /api/user/products/:id` — Returns tracked item + up to 180 historical checkpoints.
- `PATCH /api/user/products/:id` — Updates `targetPrice`, `thresholdPercentDrop`, `isActive`, `notifyEmail`, `notifyPush`.
- `DELETE /api/user/products/:id` — Removes tracked item.
- `POST /api/user/products/:id/refresh` — On-demand live scrape with a 5-minute per-product cooldown (`429` if called sooner).

### Notifications, Channels & API Keys
- `GET /api/notifications` — Returns latest 40 user alerts.
- `PATCH /api/notifications/:id/read` — Marks single alert read.
- `POST /api/notifications/read-all` — Marks all unread user alerts read.
- `GET, PATCH /api/user/settings` — Reads/updates `emailNotify`, `pushNotify`, `phone`, `isWishlistPublic`, `ntfyTopic`, and issues `telegramLinkToken`.
- `GET, POST, DELETE /api/user/channels` — Manages `DISCORD`, `SLACK`, `NTFY`, and `CUSTOM_WEBHOOK` targets (HTTPS-only + private-host SSRF rejection).
- `POST /api/user/channels/test` — Dispatches a live test payload to a configured channel.
- `GET, POST, DELETE /api/user/api-keys` — Creates (plaintext returned once), lists (prefix only), and revokes personal API keys.
- `POST, DELETE /api/push/subscribe` — Registers/removes browser VAPID push subscriptions for `public/sw.js`.
- `POST /api/telegram/webhook` — Handles `/start <token>` from Telegram Bot API to bind `telegramChatId`.

### Deals, Redirects & Operations
- `GET /api/deals` — Ranks live tracked products by discount percentage and tracker count.
- `POST /api/deals/verify` — Rate-limited live price/stock check via `scrapeUrlPreview()`.
- `GET /api/go` — Safe affiliate/store redirector restricted exclusively to allowlisted domains (`detectPlatform`).
- `GET /api/cron/price-check` — Protected by `Authorization: Bearer $CRON_SECRET`; scrapes due products with timeout and retry guards and logs to `CronRunLog`.
- `POST /api/scrape/trigger` — Admin-only manual scrape trigger for one or all active products.

---

## 4) Scraper & Statistical Analytics Specification

### Extraction Precedence
Both the Python service ([services/scraper-py/app/adapters](../services/scraper-py/app/adapters)) and the TypeScript fallback ([src/scraper](../src/scraper)) follow a resilient fallback chain:
1. **Embedded Hydration State**: Flipkart `window.__INITIAL_STATE__`, Croma `__NEXT_DATA__`.
2. **Schema.org JSON-LD**: Recursive `@graph` + `offers` array / `AggregateOffer` extraction.
3. **OpenGraph & Microdata Meta Tags**: `product:price:amount`, `og:price:amount`, `og:title`, `og:image`.
4. **Platform DOM Cascades**: Store-specific CSS selectors + Indian currency normalization (`₹1,29,999.00`).

### Statistical Price Intelligence
Implemented identically in [services/scraper-py/app/analytics.py](../services/scraper-py/app/analytics.py) and [lib/ai-prediction.ts](../lib/ai-prediction.ts):
- **Percentile Rank**: `(current - lowest) / (highest - lowest) * 100`
- **30-Day EWMA** ($\alpha = 0.3$): Exponentially weighted moving average smoothing recent price movements
- **Z-Score & Volatility %**: Standard deviation relative to historical mean
- **Signals**:
  - `BUY_NOW`: At or within 2% of recorded floor, or $\le 10\text{th}$ percentile
  - `GOOD_PRICE`: $\le 35\text{th}$ percentile or $Z \le -0.75$
  - `WAIT`: Mid-range ($35\text{th}$–$72\text{nd}$ percentile) or single-point baseline
  - `HOLD_PEAK`: $> 72\text{nd}$ percentile near recorded peak

---

## 5) Security Controls Summary

- **SSRF & Open Redirect Prevention**: `isDomainMatch()` prevents suffix spoofing (e.g., `evil-amazon.in`); `isPrivateOrLocalHost()` and Python `ipaddress` DNS checks block loopback/private/metadata IPs; `/api/go` rejects untrusted hosts.
- **CSV Formula Injection Neutralization**: `sanitizeCsvCell()` prefixes cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'`.
- **Rate Limiting**: Sliding-window throttling on auth endpoints, product creation, and live deal verification.
- **Secrets Hygiene**: SHA-256 hashing for stored API keys and password reset tokens; generic error messages on auth endpoints.

---

## 6) Frontend Routes & Component Tree

- **Routes**: `/`, `/deals`, `/extension`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/dashboard`, `/products/[id]`, `/settings`, `/wishlist/[userId]`, `/admin`.
- **Shared Chrome**: [components/navbar.tsx](../components/navbar.tsx) (with `ThemeToggle`, `NotificationBell` popover, and `LogoutButton`) and [components/footer.tsx](../components/footer.tsx) across all pages.
- **Global Providers**: [components/providers.tsx](../components/providers.tsx) wraps `next-themes` (`class` attribute) and an accessible toast + confirmation modal context (`useUi()`).
- **Data Visualization**: [components/price-chart.tsx](../components/price-chart.tsx) (Recharts `AreaChart` with `7D`/`30D`/`90D`/`ALL` filters and target `ReferenceLine`), [components/store-comparison-matrix.tsx](../components/store-comparison-matrix.tsx), and [components/price-history-table.tsx](../components/price-history-table.tsx).
