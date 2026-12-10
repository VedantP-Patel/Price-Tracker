from app.analytics import analyze_price_intelligence
from app.models import AnalyzeRequest, PricePointInput


def test_buy_now_when_at_all_time_low():
    req = AnalyzeRequest(
        current_price=24989,
        original_price=34990,
        lowest_price=24989,
        highest_price=34990,
        history=[
            PricePointInput(price=34990),
            PricePointInput(price=31990),
            PricePointInput(price=28990),
            PricePointInput(price=26490),
            PricePointInput(price=24989),
        ],
    )
    res = analyze_price_intelligence(req)
    assert res.action == "BUY_NOW"
    assert res.percentile_rank == 0.0
    assert res.confidence_score >= 80
    assert res.ewma_price > req.current_price


def test_hold_peak_when_at_maximum_price():
    req = AnalyzeRequest(
        current_price=34990,
        original_price=34990,
        lowest_price=24989,
        highest_price=34990,
        history=[
            PricePointInput(price=24989),
            PricePointInput(price=27990),
            PricePointInput(price=31990),
            PricePointInput(price=34990),
        ],
    )
    res = analyze_price_intelligence(req)
    assert res.action == "HOLD_PEAK"
    assert res.percentile_rank == 100.0
    assert res.volatility_pct > 0


def test_awaiting_data_when_zero_price():
    req = AnalyzeRequest(current_price=0, lowest_price=0, highest_price=0)
    res = analyze_price_intelligence(req)
    assert res.action == "WAIT"
    assert res.confidence_score == 0
