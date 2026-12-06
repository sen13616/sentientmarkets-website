"""gather_signals fan-out (all sources faked — no network).

Run from backend/: .venv/bin/python -m pytest tests/ -q
"""
import asyncio

from app.services import aggregator

YF = {
    "asset_type": "etf",
    "asset_meta": {"has_fear_greed": True, "has_reddit": True},
}


def _patch(monkeypatch, *, av_fails=False):
    running = {"now": 0, "peak": 0}

    def source(name, fail=False):
        async def _src(*_args):
            running["now"] += 1
            running["peak"] = max(running["peak"], running["now"])
            await asyncio.sleep(0.01)
            running["now"] -= 1
            if fail:
                raise RuntimeError("boom")
            return {"source": name}

        return _src

    monkeypatch.setattr(aggregator, "get_fear_greed_data", source("fear_greed"))
    monkeypatch.setattr(aggregator, "get_apewisdom_data", source("apewisdom"))
    monkeypatch.setattr(aggregator, "get_google_trends_data", source("google_trends"))
    monkeypatch.setattr(aggregator, "get_alpha_vantage_data", source("alpha_vantage", av_fails))
    return running


def test_alpha_vantage_runs_concurrently_with_other_sources(monkeypatch):
    running = _patch(monkeypatch)
    signals = asyncio.run(aggregator.gather_signals("SPY", yfinance_data=YF))
    assert running["peak"] == 4
    assert signals["alpha_vantage"] == {"source": "alpha_vantage"}
    assert signals["google_trends"] == {"source": "google_trends"}
    assert signals["fear_greed"] == {"source": "fear_greed"}
    assert signals["apewisdom"] == {"source": "apewisdom"}
    assert signals["finnhub"] == {}  # not requested for ETFs
    assert signals["yfinance"] is YF


def test_failing_source_degrades_to_empty_dict(monkeypatch):
    _patch(monkeypatch, av_fails=True)
    signals = asyncio.run(aggregator.gather_signals("SPY", yfinance_data=YF))
    assert signals["alpha_vantage"] == {}
    assert signals["google_trends"] == {"source": "google_trends"}


def test_forex_skips_google_trends_but_keeps_alpha_vantage(monkeypatch):
    _patch(monkeypatch)
    yf = {"asset_type": "forex", "asset_meta": {"has_fear_greed": False, "has_reddit": False}}
    signals = asyncio.run(aggregator.gather_signals("EURUSD=X", yfinance_data=yf))
    assert signals["google_trends"] == {}
    assert signals["alpha_vantage"] == {"source": "alpha_vantage"}
