from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field, HttpUrl


AvailabilityType = Literal["IN_STOCK", "OUT_OF_STOCK", "PRE_ORDER", "UNKNOWN"]
AiActionType = Literal["BUY_NOW", "GOOD_PRICE", "WAIT", "HOLD_PEAK"]


class ScrapeRequest(BaseModel):
    url: HttpUrl
    timeout_ms: int = Field(default=20000, ge=2000, le=45000)
    use_browser_fallback: bool = False


class ScrapeResponse(BaseModel):
    title: str
    current_price: float
    original_price: float | None = None
    currency: str = "INR"
    availability: AvailabilityType = "UNKNOWN"
    image_url: str | None = None
    external_id: str | None = None
    canonical_url: str | None = None
    extraction_method: str = "dom"
    platform: str


class PricePointInput(BaseModel):
    price: float = Field(gt=0)
    scraped_at: str | None = None


class AnalyzeRequest(BaseModel):
    current_price: float = Field(ge=0)
    original_price: float | None = None
    lowest_price: float = Field(ge=0)
    highest_price: float = Field(ge=0)
    history: list[PricePointInput] = Field(default_factory=list)


class AnalyzeResponse(BaseModel):
    action: AiActionType
    confidence_score: int = Field(ge=0, le=100)
    percentile_rank: float
    ewma_price: float
    z_score: float
    volatility_pct: float
    badge_label: str
    reasoning: str
