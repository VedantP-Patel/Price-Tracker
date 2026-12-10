# PricePulse v2.0

**PricePulse** is an open-source, multi-store price intelligence platform combining a **Next.js 16 + React 19 + Tailwind CSS v4** web workspace with a **Python 3.11+ FastAPI (`curl_cffi` + `selectolax`)** anti-bot scraping and statistical analytics microservice.

Designed to run reliably on **$0 free-tier infrastructure** — zero paid residential proxies, zero paid cron plans, and minimal database storage overhead.

---

## Key Features

- **Multi-Store Price Tracking**: Dedicated adapters for **Amazon** (`.in`, `.com`, `.co.uk`), **Flipkart**, **Croma**, **Reliance Digital**, and official brand flagships (**Apple**, **Samsung**, **Nike**, **Sony India**).
- **Anti-Bot Resilient Python Scraper**: Uses `curl_cffi` to impersonate Chrome/Safari TLS JA3/JA4 fingerprints, prioritizes embedded hydration JSON (`window.__INITIAL_STATE__`, `__NEXT_DATA__`) + recursive `@graph` Schema.org JSON-LD before falling back to `selectolax.lexbor` CSS selectors, and optionally escalates to **Cloudflare Browser Run** (`/browser-run/content`, 10 mins/day free) when a site presents a JS/CAPTCHA challenge.
- **Statistical Price Intelligence**: Deterministic buy/wait/hold signals computed from **historical percentile rank**, **30-day EWMA**, **Z-score**, and **price volatility** — no opaque black-box scores.
- **Free 10/15-Minute Scheduling & Keep-Alive**: Ships with a Cloudflare Worker ([cloudflare/cron-worker.ts](cloudflare/cron-worker.ts), every 10 minutes — keeps free Render/Koyeb Python containers warm 24/7 and triggers `/api/cron/price-check`) and a GitHub Actions workflow ([.github/workflows/price-check-cron.yml](.github/workflows/price-check-cron.yml)), bypassing Vercel Hobby's 1/day cron limit for `$0`.
- **Free Unlimited Alert Channels**:
  - **In-App Notification Center** (popover drawer + read/read-all state)
  - **Telegram Bot** (free deep-link `/start <token>` binding via `/api/telegram/webhook`)
  - **Discord & Slack Webhooks** (persisted per user with HTTPS SSRF guards and live test dispatch)
  - **ntfy.sh Push Topics** (zero-key mobile & desktop push)
  - **Browser Web Push (VAPID)** (`public/sw.js` + `/api/push/subscribe`)
  - **Email** via **Resend** or any free **SMTP** provider (Brevo 300/day free, Gmail App Password, etc.)
- **Free-Tier Database Efficiency**: Deduplicates `PriceHistory` checkpoints (writes only when price or stock changes, or every 24h heartbeat), reducing PostgreSQL row growth by ~85%.
- **Hardened Security**: Strict `SessionUser` DTOs (never serializing `passwordHash` over RSC), SHA-256 hashed Bearer API keys (`pp_live_...`), OAuth `state` CSRF cookie checks, `/api/go` domain allowlisting, exact subdomain SSRF guards, auth rate limiting, and CSV formula-injection neutralization.
- **Adaptive Light & Dark Fintech UI**: Built with Tailwind CSS v4, `Plus Jakarta Sans` + `JetBrains Mono`, `tabular-nums`, interactive Recharts timelines with target-price reference lines, and accessible toast/modal feedback.

---

## Architecture

```mermaid
flowchart TB
    subgraph Triggers["Free 15-Min Triggers ($0)"]
        GHA["GitHub Actions Cron (*/15 * * * *)"]
        CFW["Cloudflare Worker Cron (Optional)"]
        EXT["Browser Bookmarklet (?addUrl=)"]
    end

    subgraph WebApp["Next.js 16 + React 19 + Tailwind v4"]
        UI["App Router UI (Light / Dark)"]
        API["REST APIs + Rate Limiter"]
        CRON["/api/cron/price-check"]
        NOTIFY["Multi-Channel Dispatcher"]
    end

    subgraph PyEngine["Python FastAPI Microservice (services/scraper-py)"]
        FAST["FastAPI (/scrape, /analyze, /health)"]
        CURL["curl_cffi TLS Impersonation"]
        HYD["Hydration JSON + JSON-LD + selectolax"]
        STATS["EWMA · Percentile · Volatility"]
    end

    subgraph Data["Free-Tier Storage"]
        PG[("Neon / Supabase PostgreSQL (Prisma)")]
        REDIS[("Upstash Redis (Optional BullMQ)")]
    end

    GHA -->|Bearer CRON_SECRET| CRON
    CFW -->|Bearer CRON_SECRET| CRON
    EXT --> UI
    UI --> API
    API --> PG
    CRON --> PG
    API -->|POST /scrape| FAST
    CRON -->|POST /scrape| FAST
    FAST --> CURL --> HYD --> STATS
    CRON --> NOTIFY
    API -.->|Optional Queue| REDIS
```

---

## Project Structure

```text
├── app/                          # Next.js 16 App Router pages & API routes
│   ├── admin/                    # Admin cron & scrape failure monitoring console
│   ├── api/                      # REST endpoints (auth, products, channels, keys, cron, deals, go, push, telegram)
│   ├── dashboard/                # Watchlist dashboard (+ ?addUrl= bookmarklet support)
│   ├── deals/                    # Live tracked deals feed & real-time store verifier
│   ├── extension/                # 1-click browser bookmarklet installer
│   ├── forgot-password/          # Password reset request flow
│   ├── login/ & signup/          # Auth pages (Email + Google OAuth)
│   ├── products/[id]/            # Interactive PriceChart, cross-store matrix, history ledger & alerts
│   ├── reset-password/           # Token-verified password update page
│   ├── settings/                 # Notification channels, Web Push, Telegram, API keys, public wishlist
│   └── wishlist/[userId]/        # Shareable public wishlist page
├── components/                   # Reusable UI components & Theme/Toast providers
├── lib/                          # Auth DTOs, Prisma singleton, platform SSRF guards, analytics, rate limiter
├── prisma/                       # PostgreSQL Prisma schema
├── public/sw.js                  # Service Worker for VAPID Web Push notifications
├── services/scraper-py/          # Python 3.11+ FastAPI + curl_cffi + selectolax scraper & analytics service
├── src/                          # Notification dispatcher, BullMQ worker, TypeScript fallback scrapers
├── tests/ts/                     # Vitest unit tests
├── cloudflare/                   # Free Cloudflare Worker 15-min cron trigger template
├── .github/workflows/            # Free GitHub Actions 15-min cron workflow
├── Dockerfile & docker-compose.yml
└── docs/BUILD_DOCUMENT.md        # Detailed architecture, database & REST API specification
```

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20` (tested on `v26.11.1`)
- **Python** `>= 3.11` (tested on `3.11.15`)
- **PostgreSQL** `>= 15` (local Docker, Neon free tier, or Supabase free tier)

### 1. Configure Environment
```bash
cp .env.example .env
```
Set at minimum `DATABASE_URL` and `JWT_SECRET` (32+ chars) in `.env`.

### 2. Install Node Dependencies & Push Prisma Schema
```bash
npm install
npm run prisma:push
```

### 3. Start the Python Scraper & Analytics Service
```bash
cd services/scraper-py
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
For full documentation on the Python service, see [services/scraper-py/README.md](services/scraper-py/README.md).

### 4. Start the Next.js Web App
From the repository root:
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. (Optional) Docker Compose Full Stack
Runs PostgreSQL, Redis, Python `scraper`, `webapp` (Next.js standalone production server), and `worker` (BullMQ):
```bash
docker compose up --build -d
```

---

## Free-Tier Production Deployment Guide

1. **Database (`$0`)**: Create a free PostgreSQL database on **Neon** or **Supabase** and set `DATABASE_URL`. Run `npx prisma db push` once.
2. **Web App (`$0`)**: Deploy the Next.js app on **Vercel** (or Render / Fly.io). Leave `REDIS_HOST` empty for zero-Redis cron mode.
3. **Python Scraper (`$0`)**: Deploy `services/scraper-py` using its [Dockerfile](services/scraper-py/Dockerfile) on **Render Free Web Service** / **Fly.io** / **Railway**, and set `SCRAPER_SERVICE_URL` + `SCRAPER_SERVICE_SECRET` in Vercel. *(If `SCRAPER_SERVICE_URL` is omitted, Next.js automatically falls back to its built-in TypeScript extractor.)*
4. **15-Minute Cron (`$0`)**:
   - **GitHub Actions**: Add `APP_URL` and `CRON_SECRET` as repository secrets in GitHub Settings → Secrets and variables → Actions. [.github/workflows/price-check-cron.yml](.github/workflows/price-check-cron.yml) will automatically call `/api/cron/price-check` every 15 minutes.
   - **Alternative (Cloudflare Workers)**: Deploy [cloudflare/cron-worker.ts](cloudflare/cron-worker.ts) using `npx wrangler deploy` from `cloudflare/`.
5. **Free Unlimited Notifications (`$0`)**:
   - **Telegram**: Create a bot via `@BotFather`, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_BOT_USERNAME`, register `https://<your-domain>/api/telegram/webhook`, and click **Connect Telegram** in Settings.
   - **Discord / Slack / ntfy.sh**: Add directly from the **Settings** page in the UI.
   - **Web Push**: Generate keys with `npx web-push generate-vapid-keys`, set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, and `VAPID_PRIVATE_KEY`, then click **Enable** in Settings.
   - **Email**: Set `RESEND_API_KEY` (3,000/mo free) or `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` (e.g., Brevo 300/day free or Gmail App Password).

---

## Developer REST API Quickstart

Generate a personal API key (`pp_live_...`) in **Settings → Developer API Keys**, then query or add tracked products programmatically:

```bash
# List tracked products
curl -H "Authorization: Bearer pp_live_your_token_here" \
  https://your-domain.com/api/user/products

# Track a new product URL
curl -X POST https://your-domain.com/api/user/products \
  -H "Authorization: Bearer pp_live_your_token_here" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.amazon.in/dp/B09XS7JWHH","targetPrice":22990,"thresholdPercentDrop":10}'
```

---

## Verification & Testing

```bash
npm run lint        # ESLint 9 flat config check
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm test            # Vitest unit tests (platform guards, validators, analytics, CSV)
npm run build       # Prisma generate + Next.js 16 production build
```

Python tests:
```bash
cd services/scraper-py
pytest -v
```

For full technical specifications, see [docs/BUILD_DOCUMENT.md](docs/BUILD_DOCUMENT.md) and [CHANGELOG.md](CHANGELOG.md).
