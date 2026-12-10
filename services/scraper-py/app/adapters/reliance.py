from __future__ import annotations

from typing import Any
from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.adapters.base import BaseAdapter
from app.parsers.common import clean_price


class RelianceDigitalAdapter(BaseAdapter):
    platform_name = "reliancedigital"
    supported_domains = ("reliancedigital.in",)

    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        title = None
        for sel in ("h1.pdp__title", "h1[itemprop='name']", "h1"):
            node = tree.css_first(sel)
            if node and node.text(strip=True):
                title = node.text(strip=True)
                break

        current_price = None
        for sel in (".pdp__offerPrice", "[data-testid='pdp-price']", ".TextWeb__Text-sc-1cyx778-0"):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val:
                    current_price = val
                    break

        original_price = None
        for sel in (".pdp__mrpPrice", ".pdp__strikePrice"):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val and (current_price is None or val > current_price):
                    original_price = val
                    break

        return {
            "title": title,
            "current_price": current_price,
            "original_price": original_price,
            "currency": "INR",
            "availability": "IN_STOCK" if current_price else "UNKNOWN",
            "extraction_method": "reliance-dom" if current_price else None,
        }
