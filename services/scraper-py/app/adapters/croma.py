from __future__ import annotations

from typing import Any
from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.adapters.base import BaseAdapter
from app.parsers.common import clean_price, extract_next_data


class CromaAdapter(BaseAdapter):
    platform_name = "croma"
    supported_domains = ("croma.com",)

    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        next_data = extract_next_data(tree)
        next_price = None
        next_title = None
        if next_data:
            page_props = next_data.get("props", {}).get("pageProps", {})
            pdp = page_props.get("productDetails") or page_props.get("pdpData") or {}
            if isinstance(pdp, dict):
                next_title = pdp.get("name") or pdp.get("title")
                price_info = pdp.get("price") or {}
                if isinstance(price_info, dict):
                    next_price = clean_price(price_info.get("value") or price_info.get("sellingPrice"))

        title = next_title
        if not title:
            for sel in ("h1.pd-title", "h1.product-title", "h1.pdp-title", '[data-testid="product-title"]', "h1"):
                node = tree.css_first(sel)
                if node and node.text(strip=True):
                    title = node.text(strip=True)
                    break

        current_price = next_price
        if current_price is None:
            for sel in (".pdp-price .amount", ".new-price .amount", ".amount", '[data-testid="price"]'):
                node = tree.css_first(sel)
                if node:
                    val = clean_price(node.text(strip=True))
                    if val:
                        current_price = val
                        break

        original_price = None
        for sel in (".old-price .amount", ".strike-price", ".mrp .amount"):
            node = tree.css_first(sel)
            if node:
                val = clean_price(node.text(strip=True))
                if val and (current_price is None or val > current_price):
                    original_price = val
                    break

        avail_node = tree.css_first(".stock-status, [data-testid='stock'], .availability")
        avail_text = avail_node.text(strip=True).lower() if avail_node else ""
        availability = "IN_STOCK" if current_price else "UNKNOWN"
        if "out of stock" in avail_text or "unavailable" in avail_text:
            availability = "OUT_OF_STOCK"
        elif "pre-order" in avail_text:
            availability = "PRE_ORDER"

        return {
            "title": title,
            "current_price": current_price,
            "original_price": original_price,
            "currency": "INR",
            "availability": availability,
            "extraction_method": "croma-next-data" if next_price else ("croma-dom" if current_price else None),
        }
