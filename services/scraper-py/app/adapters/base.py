from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any
from urllib.parse import urlparse

from selectolax.lexbor import LexborHTMLParser as HTMLParser

from app.models import ScrapeResponse
from app.parsers.common import extract_json_ld, extract_meta_tags
from app.security import is_domain_match


class BaseAdapter(ABC):
    platform_name: str
    supported_domains: tuple[str, ...]

    def can_handle(self, url: str) -> bool:
        host = urlparse(url).hostname or ""
        return any(is_domain_match(host, d) for d in self.supported_domains)

    @abstractmethod
    def parse_specific(self, tree: HTMLParser, html: str, url: str) -> dict[str, Any]:
        """Platform-specific extraction (hydration JSON + DOM selectors)."""

    def scrape_html(self, html: str, url: str) -> ScrapeResponse:
        tree = HTMLParser(html)
        json_ld = extract_json_ld(tree)
        meta = extract_meta_tags(tree)
        specific = self.parse_specific(tree, html, url)

        title = specific.get("title") or json_ld.get("title") or meta.get("title")
        current_price = (
            specific.get("current_price")
            if specific.get("current_price") is not None
            else json_ld.get("current_price") or meta.get("current_price")
        )

        if not title or not current_price or current_price <= 0:
            raise ValueError("SCRAPER_EXTRACTION_FAILED: Missing valid product title or price")

        original_price = (
            specific.get("original_price")
            or json_ld.get("original_price")
        )
        if original_price is not None and original_price <= current_price:
            original_price = None

        availability = specific.get("availability")
        if not availability or availability == "UNKNOWN":
            availability = json_ld.get("availability") or "IN_STOCK"

        extraction_method = (
            specific.get("extraction_method")
            or json_ld.get("extraction_method")
            or meta.get("extraction_method")
            or "dom"
        )

        return ScrapeResponse(
            title=" ".join(str(title).split()),
            current_price=float(current_price),
            original_price=float(original_price) if original_price else None,
            currency=specific.get("currency") or json_ld.get("currency") or meta.get("currency") or "INR",
            availability=availability,
            image_url=specific.get("image_url") or json_ld.get("image_url") or meta.get("image_url"),
            external_id=specific.get("external_id"),
            canonical_url=specific.get("canonical_url") or json_ld.get("canonical_url") or meta.get("canonical_url"),
            extraction_method=extraction_method,
            platform=self.platform_name,
        )
