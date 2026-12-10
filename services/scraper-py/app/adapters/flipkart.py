from __future__ import annotations

import json
import re
from typing import Any
from urllib.parse import parse_qs, urlparse

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.adapters.base import BaseAdapter
from app.parsers.common import clean_price


def _extract_flipkart_initial_state(html: str) -> dict[str, Any] | None:
    match = re.search(r"window\.__INITIAL_STATE__\s*=\s*(\{.*?\})\s*;\s*</script>", html, re.DOTALL)
    if not match:
        return None
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return None


def _find_pricing_recursive(obj: Any) -> dict[str, Any] | None:
    if isinstance(obj, dict):
        if "finalPrice" in obj and isinstance(obj["finalPrice"], dict) and "decimalValue" in obj["finalPrice"]:
            return obj
        for val in obj.values():
            found = _find_pricing_recursive(val)
            if found:
                return found
    elif isinstance(obj, list):
        for item in obj:
            found = _find_pricing_recursive(item)
            if found:
                return found
    return None


class FlipkartAdapter(BaseAdapter):
    platform_name = "flipkart"
    supported_domains = ("flipkart.com",)

    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        # 1. Try resilient hydration JSON first (survives Flipkart class obfuscation)
        state = _extract_flipkart_initial_state(html)
        hydration_price: float | None = None
        hydration_mrp: float | None = None
        if state:
            pricing = _find_pricing_recursive(state)
            if pricing:
                hydration_price = clean_price(pricing.get("finalPrice", {}).get("decimalValue"))
                mrp_obj = pricing.get("mrp") or {}
                if isinstance(mrp_obj, dict):
                    hydration_mrp = clean_price(mrp_obj.get("decimalValue"))

        # 2. Fallback CSS cascade
        title = None
        for sel in ("h1 span.VU-ZEz", "span.VU-ZEz", "span.B_NuCI", "h1._6EBuvT span", "h1"):
            node = tree.css_first(sel)
            if node and node.text(strip=True):
                title = node.text(strip=True)
                break

        current_price = hydration_price
        if current_price is None:
            for sel in ("div.Nx9bqj.CxhGGd", "div.Nx9bqj._4b5DiR", "div.Nx9bqj", "div._30jeq3._16Jk6d", "._30jeq3"):
                node = tree.css_first(sel)
                if node:
                    val = clean_price(node.text(strip=True))
                    if val:
                        current_price = val
                        break

        original_price = hydration_mrp
        if original_price is None:
            for sel in ("div.yRaY8j.A6u-Iq", "div.yRaY8j", "div._3I9_wc._2p6lqe"):
                node = tree.css_first(sel)
                if node:
                    val = clean_price(node.text(strip=True))
                    if val and (current_price is None or val > current_price):
                        original_price = val
                        break

        availability = "IN_STOCK"
        oos_text = html[:30000].lower()
        if "notify me" in oos_text and ("currently out of stock" in oos_text or "sold out" in oos_text):
            availability = "OUT_OF_STOCK"

        image_url = None
        for sel in ("img.DByuf4", "img._396cs4", "img._2r_T1I"):
            node = tree.css_first(sel)
            if node and node.attributes.get("src"):
                image_url = node.attributes.get("src")
                break

        parsed = urlparse(url)
        pid = parse_qs(parsed.query).get("pid", [None])[0]

        return {
            "title": title,
            "current_price": current_price,
            "original_price": original_price,
            "currency": "INR",
            "availability": availability,
            "image_url": image_url,
            "external_id": pid,
            "extraction_method": "flipkart-hydration" if hydration_price else ("flipkart-dom" if current_price else None),
        }
