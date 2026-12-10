from __future__ import annotations

import os
import random
from fastapi import Depends, FastAPI, HTTPException, status
from curl_cffi.requests import AsyncSession

from app.adapters import ADAPTERS
from app.analytics import analyze_price_intelligence
from app.models import AnalyzeRequest, AnalyzeResponse, ScrapeRequest, ScrapeResponse
from app.security import SUPPORTED_DOMAINS, assert_safe_public_url, verify_scraper_secret

app = FastAPI(
    title="PricePulse Scraper & Analytics Engine",
    version="2.0.0",
    description="TLS-impersonating product scraper and statistical price analyzer",
)

BROWSER_IMPERSONATIONS = ("chrome124", "chrome120", "safari17_0", "edge101")


async def _fetch_with_curl_cffi(url: str, timeout_s: float) -> str:
    impersonate = random.choice(BROWSER_IMPERSONATIONS)
    headers = {
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
    }
    proxy = os.getenv("SCRAPER_PROXY_URL", "").strip() or None
    async with AsyncSession(impersonate=impersonate, timeout=timeout_s) as session:
        response = await session.get(url, headers=headers, proxy=proxy, allow_redirects=True)
        if response.status_code in (403, 429, 503):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"SCRAPE_BLOCKED_HTTP_{response.status_code}",
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"HTTP_ERROR_{response.status_code}",
            )
        return response.text


async def _fetch_with_playwright(url: str, timeout_ms: int) -> str:
    try:
        from playwright.async_api import async_playwright
    except ImportError as exc:
        raise HTTPException(
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            detail="Playwright browser fallback is not installed in this environment.",
        ) from exc

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        try:
            page = await browser.new_page(locale="en-IN")
            await page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            await page.wait_for_timeout(1500)
            return await page.content()
        finally:
            await browser.close()


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "engine": "python-curl_cffi-selectolax",
        "platforms": list(SUPPORTED_DOMAINS.keys()),
    }


@app.post("/scrape", response_model=ScrapeResponse, dependencies=[Depends(verify_scraper_secret)])
async def scrape_product(req: ScrapeRequest):
    url = str(req.url)
    assert_safe_public_url(url)

    adapter = next((a for a in ADAPTERS if a.can_handle(url)), None)
    if not adapter:
        raise HTTPException(status_code=400, detail="NO_ADAPTER_FOUND")

    timeout_s = max(2.0, req.timeout_ms / 1000.0)
    html: str
    try:
        html = await _fetch_with_curl_cffi(url, timeout_s)
        return adapter.scrape_html(html, url)
    except (HTTPException, ValueError) as first_err:
        if req.use_browser_fallback or os.getenv("ENABLE_PLAYWRIGHT", "false").lower() == "true":
            html = await _fetch_with_playwright(url, req.timeout_ms)
            return adapter.scrape_html(html, url)
        if isinstance(first_err, HTTPException):
            raise first_err
        raise HTTPException(status_code=422, detail=str(first_err)) from first_err


@app.post("/analyze", response_model=AnalyzeResponse, dependencies=[Depends(verify_scraper_secret)])
async def analyze_price(req: AnalyzeRequest):
    return analyze_price_intelligence(req)
