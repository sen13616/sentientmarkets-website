"""Caching behaviour of the Google Trends source (pytrends + Redis faked).

Run from backend/: .venv/bin/python -m pytest tests/ -q
"""
import asyncio

import pytest

from app.services.sources import google_trends as gt

SAMPLE = {
    "source": "Google Trends",
    "current_interest": 60,
    "interest_7d_ago": 50,
    "interest_change_percent": 20.0,
    "trend_direction": "Rising",
    "related_rising_queries": ["a"],
}


@pytest.fixture
def fake(monkeypatch):
    state = {"store": {}, "fetches": 0, "result": dict(SAMPLE), "ttl": None}

    async def get_cached(key):
        return state["store"].get(key)

    async def set_cached(key, value, ttl):
        state["store"][key] = value
        state["ttl"] = ttl

    def fetch(ticker):
        state["fetches"] += 1
        if isinstance(state["result"], Exception):
            raise state["result"]
        return state["result"]

    monkeypatch.setattr(gt, "get_cached", get_cached)
    monkeypatch.setattr(gt, "set_cached", set_cached)
    monkeypatch.setattr(gt, "_fetch_trends", fetch)
    return state


def test_miss_fetches_and_caches(fake):
    assert asyncio.run(gt.get_google_trends_data("SPY")) == SAMPLE
    assert fake["fetches"] == 1
    assert fake["store"] == {"trends:SPY": SAMPLE}
    assert fake["ttl"] == gt.TRENDS_TTL


def test_hit_skips_fetch(fake):
    fake["store"]["trends:SPY"] = SAMPLE
    assert asyncio.run(gt.get_google_trends_data("SPY")) == SAMPLE
    assert fake["fetches"] == 0


def test_cache_is_per_ticker(fake):
    fake["store"]["trends:SPY"] = SAMPLE
    asyncio.run(gt.get_google_trends_data("QQQ"))
    assert fake["fetches"] == 1


def test_empty_result_not_cached(fake):
    fake["result"] = {}
    assert asyncio.run(gt.get_google_trends_data("SPY")) == {}
    assert fake["store"] == {}


def test_fetch_error_returns_empty_and_not_cached(fake):
    fake["result"] = RuntimeError("429")
    assert asyncio.run(gt.get_google_trends_data("SPY")) == {}
    assert fake["store"] == {}
