from __future__ import annotations

import re
from typing import Any
from urllib.parse import urlparse

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.adapters.base import BaseAdapter
from app.parsers.common import clean_price


class AmazonAdapter(BaseAdapter):
    platform_name = "amazon"
    supported_domains = ("amazon.in", "amazon.com", "amazon.co.uk")

    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        # Detect Amazon bot challenge / captcha page early
        lower_html = html[:6000].lower()
        if "validatecaptcha" in lower_html or "sorry, we just need to make sure you're not a robot" in lower_html:
            raise ValueError("SCRAPE_CAPTCHA_CHALLENGE")

        title = None
        for sel in ("#productTitle", "#title", "h1.a-size-large", ".qa-title-text"):
            node = tree.css_first(sel)
            if node and node.text(strip=True):
                title = node.text(strip=True)
                break

        current_price = None
        for sel in (
            ".a-price.a-text-price.header-price .a-offscreen",
            "#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen",
            "#corePriceDisplay_desktop_feature_div .a-price-whole",
            "#corePrice_feature_div .a-offscreen",
            "#priceblock_dealprice",
            "#priceblock_ourprice",
            ".a-price .a-offscreen",
        ):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val:
                    current_price = val
                    break

        original_price = None
        for sel in (
            "#corePriceDisplay_desktop_feature_div .basisPrice .a-offscreen",
            "#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen",
            ".a-price.a-text-price .a-offscreen",
        ):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val and (current_price is None or val > current_price):
                    original_price = val
                    break

        avail_node = tree.css_first("#availability")
        avail_text = avail_node.text(strip=True).lower() if avail_node else ""
        availability = "IN_STOCK"
        if "currently unavailable" in avail_text or "out of stock" in avail_text:
            availability = "OUT_OF_STOCK"
        elif "pre-order" in avail_text:
            availability = "PRE_ORDER"
        elif not avail_text and not current_price:
            availability = "UNKNOWN"

        image_url = None
        for sel in ("#landingImage", "#imgBlkFront", ".a-dynamic-image"):
            node = tree.css_first(sel)
            if node:
                image_url = node.attributes.get("data-old-hires") or node.attributes.get("src")
                if image_url:
                    break

        asin_match = re.search(r"/(?:dp|gp/product)/([A-Z0-9]{10})", url, re.IGNORECASE)
        external_id = asin_match.group(1).upper() if asin_match else None

        parsed = urlparse(url)
        host = parsed.hostname or "www.amazon.in"
        canonical = f"https://{host}/dp/{external_id}" if external_id else None
        currency = "INR" if ".in" in host else ("GBP" if ".co.uk" in host else "USD")

        return {
            "title": title,
            "current_price": current_price,
            "original_price": original_price,
            "currency": currency,
            "availability": availability,
            "image_url": image_url,
            "external_id": external_id,
            "canonical_url": canonical,
            "extraction_method": "amazon-dom" if current_price else None,
        }
