from __future__ import annotations

import math
from app.models import AnalyzeRequest, AnalyzeResponse


def compute_ewma(prices: list[float], alpha: float = 0.3) -> float:
    if not prices:
        return 0.0
    ewma = prices[0]
    for p in prices[1:]:
        ewma = alpha * p + (1.0 - alpha) * ewma
    return ewma


def analyze_price_intelligence(req: AnalyzeRequest) -> AnalyzeResponse:
    cur = float(req.current_price)
    if cur <= 0:
        return AnalyzeResponse(
            action="WAIT",
            confidence_score=0,
            percentile_rank=50.0,
            ewma_price=0.0,
            z_score=0.0,
            volatility_pct=0.0,
            badge_label="Awaiting Data",
            reasoning="Pending initial successful scrape before computing price position.",
        )

    history_prices = [float(pt.price) for pt in req.history if pt.price > 0]
    if not history_prices:
        history_prices = [cur]

    low = min([p for p in [req.lowest_price, *history_prices, cur] if p > 0])
    high_candidates = [p for p in [req.highest_price, req.original_price or 0.0, *history_prices, cur] if p > 0]
    high = max(high_candidates) if high_candidates else cur

    span = high - low
    percentile_rank = ((cur - low) / span * 100.0) if span > 0 else 0.0

    ewma = compute_ewma(history_prices)
    mean = sum(history_prices) / len(history_prices)
    variance = sum((p - mean) ** 2 for p in history_prices) / len(history_prices)
    std_dev = math.sqrt(variance)
    z_score = ((cur - mean) / std_dev) if std_dev > 1e-6 else 0.0
    volatility_pct = (std_dev / mean * 100.0) if mean > 0 else 0.0

    samples = len(history_prices)
    ewma_diff_pct = ((ewma - cur) / ewma * 100.0) if ewma > 0 else 0.0

    if cur <= low * 1.02 or percentile_rank <= 10.0:
        confidence = min(96, 72 + min(samples, 12) * 2)
        return AnalyzeResponse(
            action="BUY_NOW",
            confidence_score=confidence,
            percentile_rank=round(percentile_rank, 1),
            ewma_price=round(ewma, 2),
            z_score=round(z_score, 2),
            volatility_pct=round(volatility_pct, 2),
            badge_label=f"Buy Now · {confidence}%",
            reasoning=(
                f"At {round(percentile_rank)}th percentile of {samples} recorded checks"
                + (f" ({ewma_diff_pct:.1f}% below moving average)." if ewma_diff_pct > 0.5 else " (near recorded floor).")
            ),
        )

    if percentile_rank <= 35.0 or z_score <= -0.75:
        confidence = min(88, 65 + min(samples, 10) * 2)
        return AnalyzeResponse(
            action="GOOD_PRICE",
            confidence_score=confidence,
            percentile_rank=round(percentile_rank, 1),
            ewma_price=round(ewma, 2),
            z_score=round(z_score, 2),
            volatility_pct=round(volatility_pct, 2),
            badge_label=f"Good Deal · {confidence}%",
            reasoning=(
                f"Lower third of historical range ({round(percentile_rank)}th percentile"
                f"{f', {ewma_diff_pct:.1f}% under EWMA' if ewma_diff_pct > 0.5 else ''})."
            ),
        )

    if percentile_rank <= 72.0:
        confidence = min(78, 55 + min(samples, 10) * 2)
        return AnalyzeResponse(
            action="WAIT",
            confidence_score=confidence,
            percentile_rank=round(percentile_rank, 1),
            ewma_price=round(ewma, 2),
            z_score=round(z_score, 2),
            volatility_pct=round(volatility_pct, 2),
            badge_label=f"Watch & Wait · {confidence}%",
            reasoning=(
                f"Mid-range ({round(percentile_rank)}th percentile, {volatility_pct:.1f}% volatility). "
                f"Target alert near ₹{round(low * 1.03):,} recommended."
            ),
        )

    confidence = min(85, 60 + min(samples, 10) * 2)
    return AnalyzeResponse(
        action="HOLD_PEAK",
        confidence_score=confidence,
        percentile_rank=round(percentile_rank, 1),
        ewma_price=round(ewma, 2),
        z_score=round(z_score, 2),
        volatility_pct=round(volatility_pct, 2),
        badge_label=f"Near Peak · Hold",
        reasoning=(
            f"Trading at {round(percentile_rank)}th percentile near peak ₹{round(high):,}. "
            f"Wait for a pullback toward ₹{round(ewma):,}."
        ),
    )
