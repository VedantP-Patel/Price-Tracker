# PricePulse Python Scraper & Analytics Service

FastAPI microservice providing TLS-impersonating web scraping (`curl_cffi` + `selectolax.lexbor`) and statistical price intelligence for the PricePulse web application.

## Capabilities

- **Browser TLS Impersonation**: Uses `curl_cffi.requests.AsyncSession` (`chrome124`, `chrome120`, `safari17_0`, `edge101`) to avoid standard HTTP client TLS fingerprint blocks without paid proxies.
- **Fast HTML5 Parsing**: Uses `selectolax.lexbor.LexborHTMLParser`.
- **Platform Adapters**:
  - `amazon.py` (`amazon.in`, `amazon.com`, `amazon.co.uk`) — ASIN normalization, captcha detection, price/MRP selectors
  - `flipkart.py` (`flipkart.com`) — `window.__INITIAL_STATE__` hydration JSON extraction + CSS fallback
  - `croma.py` (`croma.com`) — `__NEXT_DATA__` + JSON-LD `@graph` + DOM fallback
  - `reliance.py` (`reliancedigital.in`) — PDP selectors + JSON-LD fallback
  - `brand_store.py` (`apple.com`, `samsung.com`, `nike.com`, `sony.co.in`) — Schema.org JSON-LD + OpenGraph + DOM
- **SSRF Protection** (`app/security.py`): Enforces exact domain boundaries (`is_domain_match`) and blocks loopback/private/link-local IP literals and resolved private IPs.
- **Optional Playwright Escalation**: If `ENABLE_PLAYWRIGHT=true` (and `playwright` is installed), falls back to headless Chromium when `curl_cffi` hits a JS challenge.

## API Endpoints

All `POST` endpoints verify the `X-Scraper-Secret` header when `SCRAPER_SERVICE_SECRET` is configured.

### `GET /health`
Returns service readiness and supported platform keys.

### `POST /scrape`
Request:
```json
{
  "url": "https://www.amazon.in/dp/B09XS7JWHH",
  "timeout_ms": 20000,
  "use_browser_fallback": false
}
```
Response:
```json
{
  "title": "Sony WH-1000XM5 Wireless Headphones",
  "current_price": 24989.0,
  "original_price": 34990.0,
  "currency": "INR",
  "availability": "IN_STOCK",
  "image_url": "https://...",
  "external_id": "B09XS7JWHH",
  "canonical_url": "https://www.amazon.in/dp/B09XS7JWHH",
  "extraction_method": "amazon-dom",
  "platform": "amazon"
}
```

### `POST /analyze`
Computes `action` (`BUY_NOW`, `GOOD_PRICE`, `WAIT`, `HOLD_PEAK`), `confidence_score`, `percentile_rank`, `ewma_price`, `z_score`, and `volatility_pct` from price history.

## Local Setup & Tests

```bash
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# Run unit tests
pytest -v

# Start server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
