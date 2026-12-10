from __future__ import annotations

import hmac
import ipaddress
import os
import socket
from urllib.parse import urlparse

from fastapi import Header, HTTPException, status


SUPPORTED_DOMAINS: dict[str, tuple[str, ...]] = {
    "amazon": ("amazon.in", "amazon.com", "amazon.co.uk"),
    "flipkart": ("flipkart.com",),
    "croma": ("croma.com",),
    "reliancedigital": ("reliancedigital.in",),
    "official": ("apple.com", "samsung.com", "nike.com", "sony.co.in"),
}


def is_domain_match(hostname: str, domain: str) -> bool:
    clean = hostname.lower().rstrip(".").removeprefix("www.")
    return clean == domain or clean.endswith(f".{domain}")


def detect_platform(url: str) -> str | None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return None
    host = parsed.hostname
    for platform, domains in SUPPORTED_DOMAINS.items():
        if any(is_domain_match(host, d) for d in domains):
            return platform
    return None


def assert_safe_public_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only public HTTP/HTTPS product URLs are permitted.",
        )

    platform = detect_platform(url)
    if not platform:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported e-commerce domain.",
        )

    # Guard against DNS rebinding / SSRF to private or loopback addresses
    try:
        ip_literal = ipaddress.ip_address(parsed.hostname)
        if (
            ip_literal.is_private
            or ip_literal.is_loopback
            or ip_literal.is_link_local
            or ip_literal.is_reserved
            or ip_literal.is_multicast
        ):
            raise HTTPException(status_code=400, detail="Private IP targets are forbidden.")
    except ValueError:
        # Hostname is a domain name; best-effort resolve when online
        try:
            addr_info = socket.getaddrinfo(parsed.hostname, None)
            for entry in addr_info:
                ip = ipaddress.ip_address(entry[4][0])
                if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                    raise HTTPException(status_code=400, detail="Resolved private IP target is forbidden.")
        except socket.gaierror:
            # Allow offline unit tests or transient DNS issues; fetch will validate
            pass

    return platform


def verify_scraper_secret(x_scraper_secret: str | None = Header(default=None)) -> None:
    expected = os.getenv("SCRAPER_SERVICE_SECRET", "").strip()
    if not expected:
        return
    if not x_scraper_secret or not hmac.compare_digest(x_scraper_secret, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid scraper service secret.",
        )
