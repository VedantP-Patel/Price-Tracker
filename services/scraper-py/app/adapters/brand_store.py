from __future__ import annotations

from typing import Any
from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.adapters.base import BaseAdapter
from app.parsers.common import clean_price


class BrandStoreAdapter(BaseAdapter):
    platform_name = "official"
    supported_domains = ("apple.com", "samsung.com", "nike.com", "sony.co.in")

    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        title = None
        for sel in ("h1.rf-pdp-title", "h1.product-title", "h1"):
            node = tree.css_first(sel)
            if node and node.text(strip=True):
                title = node.text(strip=True)
                break

        current_price = None
        for sel in (
            ".rc-prices-fullprice",
            "[data-testid='product-price']",
            ".product-price",
            ".price-current",
            ".cp-price",
        ):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val:
                    current_price = val
                    break

        currency = "INR" if ".in" in url or "/in/" in url else "USD"
        return {
            "title": title,
            "current_price": current_price,
            "currency": currency,
            "availability": "IN_STOCK" if current_price else "UNKNOWN",
            "extraction_method": "brand-dom" if current_price else None,
        }
