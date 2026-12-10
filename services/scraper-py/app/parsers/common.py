from __future__ import annotations

import json
import re
from typing import Any

from selectolax.lexbor import LexborHTMLParser as HTMLParser


def clean_price(raw: Any) -> float | None:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        val = float(raw)
        return val if val > 0 else None

    text = str(raw).strip()
    if not text:
        return None

    # Match numbers like 1,29,999.00 or 24989 or 1299.50
    match = re.search(r"([0-9][0-9,]*(?:\.[0-9]{1,2})?)", text)
    if not match:
        return None
    cleaned = match.group(1).replace(",", "")
    try:
        val = float(cleaned)
        return val if val > 0 else None
    except ValueError:
        return None


def _normalize_availability(raw: str | None) -> str:
    val = (raw or "").lower()
    if not val:
        return "UNKNOWN"
    if "outofstock" in val or "out of stock" in val or "soldout" in val or "unavailable" in val:
        return "OUT_OF_STOCK"
    if "preorder" in val or "pre-order" in val:
        return "PRE_ORDER"
    if "instock" in val or "in stock" in val or "available" in val:
        return "IN_STOCK"
    return "UNKNOWN"


def _iter_json_ld_nodes(node: Any):
    if isinstance(node, list):
        for item in node:
            yield from _iter_json_ld_nodes(item)
    elif isinstance(node, dict):
        if "@graph" in node:
            yield from _iter_json_ld_nodes(node["@graph"])
        yield node


def extract_json_ld(tree: HTMLParser) -> dict[str, Any]:
    for script in tree.css('script[type="application/ld+json"]'):
        raw = script.text(strip=True)
        if not raw:
            continue
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            continue

        for node in _iter_json_ld_nodes(payload):
            node_type = node.get("@type")
            is_product = node_type == "Product" or (
                isinstance(node_type, list) and "Product" in node_type
            )
            if not is_product:
                continue

            offers = node.get("offers")
            offer: dict[str, Any] | None = None
            if isinstance(offers, list) and offers:
                offer = offers[0] if isinstance(offers[0], dict) else None
            elif isinstance(offers, dict):
                offer = offers

            if not offer:
                continue

            price = clean_price(
                offer.get("price") or offer.get("lowPrice") or offer.get("highPrice")
            )
            if not price:
                continue

            image = node.get("image")
            if isinstance(image, list):
                image = image[0] if image else None
            elif isinstance(image, dict):
                image = image.get("url")

            return {
                "title": node.get("name"),
                "current_price": price,
                "original_price": clean_price(offer.get("highPrice")),
                "currency": offer.get("priceCurrency") or "INR",
                "availability": _normalize_availability(offer.get("availability")),
                "image_url": image if isinstance(image, str) else None,
                "canonical_url": node.get("url") if isinstance(node.get("url"), str) else None,
                "extraction_method": "json-ld",
            }
    return {}


def extract_meta_tags(tree: HTMLParser) -> dict[str, Any]:
    def meta(selector: str) -> str | None:
        node = tree.css_first(selector)
        return node.attributes.get("content") if node else None

    title = meta('meta[property="og:title"]') or (
        tree.css_first("title").text(strip=True) if tree.css_first("title") else None
    )
    image = meta('meta[property="og:image"]') or meta('meta[name="twitter:image"]')
    price_raw = (
        meta('meta[property="product:price:amount"]')
        or meta('meta[property="og:price:amount"]')
        or meta('meta[itemprop="price"]')
    )
    price = clean_price(price_raw)
    currency = meta('meta[property="product:price:currency"]') or meta('meta[property="og:price:currency"]')
    canonical_node = tree.css_first('link[rel="canonical"]')
    canonical = canonical_node.attributes.get("href") if canonical_node else meta('meta[property="og:url"]')

    result: dict[str, Any] = {}
    if title:
        result["title"] = title
    if image:
        result["image_url"] = image
    if price:
        result["current_price"] = price
        result["extraction_method"] = "meta-tags"
    if currency:
        result["currency"] = currency
    if canonical:
        result["canonical_url"] = canonical
    return result


def extract_next_data(tree: HTMLParser) -> dict[str, Any] | None:
    node = tree.css_first("script#__NEXT_DATA__")
    if not node:
        return None
    raw = node.text(strip=True)
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None
