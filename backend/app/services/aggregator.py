"""
Engine: v1 (local scorer). Signal fan-out for /api/sentiment/{ticker}.

Collects signals from all data sources concurrently and assembles them into
a single signals dictionary that is passed to the scorer (services/scorer.py).
Sources are filtered based on asset type to avoid wasted API calls.

Alpha Vantage runs in the same concurrent group as the other sources: its
rate limit is per API key and no other source calls it, so waiting for the
slower sources (Google Trends takes ~5 s) before starting it only added
latency without reducing the number or rate of Alpha Vantage requests.
"""
import asyncio
import logging

from app.services.sources.yfinance import get_yfinance_data
from app.services.sources.fear_greed import get_fear_greed_data
from app.services.sources.apewisdom import get_apewisdom_data
from app.services.sources.finnhub import get_finnhub_data
from app.services.sources.alpha_vantage import get_alpha_vantage_data
from app.services.sources.google_trends import get_google_trends_data

logger = logging.getLogger(__name__)


async def gather_signals(ticker: str, yfinance_data: dict | None = None) -> dict:
    """Collect signals from all relevant sources based on asset type.

    Pass *yfinance_data* when the caller already fetched it (e.g. for the
    existence check in sentiment_service) to avoid a duplicate fetch.
    """
    logger.info("Gathering signals for %s", ticker)

    # Step 1 — always fetch yfinance first to detect asset type
    if yfinance_data is None:
        yfinance_data = await get_yfinance_data(ticker)
    asset_type = yfinance_data.get('asset_type', 'stock')
    asset_meta = yfinance_data.get('asset_meta', {})

    logger.info("Asset type for %s: %s", ticker, asset_type)

    # Step 2 — build list of coroutines based on asset type
    tasks = {}

    # Fear & Greed — stocks, ETFs, indices only
    if asset_meta.get('has_fear_greed', True):
        tasks['fear_greed'] = get_fear_greed_data()

    # Reddit — stocks, ETFs, crypto only
    if asset_meta.get('has_reddit', True):
        tasks['apewisdom'] = get_apewisdom_data(ticker)

    # Finnhub — stocks only (insider + earnings)
    if asset_meta.get('has_insider', False) or asset_meta.get('has_earnings', False):
        tasks['finnhub'] = get_finnhub_data(ticker)

    # Google Trends — everything except forex
    if asset_type != 'forex':
        tasks['google_trends'] = get_google_trends_data(ticker)

    # Alpha Vantage — every asset type (news sentiment + RSI)
    tasks['alpha_vantage'] = get_alpha_vantage_data(ticker)

    # Step 3 — run all selected tasks concurrently. A failing source degrades
    # to an empty dict; it never fails the whole request.
    results = await asyncio.gather(*tasks.values(), return_exceptions=True)
    task_results = {}
    for key, result in zip(tasks.keys(), results):
        if isinstance(result, Exception):
            logger.warning("%s failed for %s: %s", key, ticker, result)
            task_results[key] = {}
        else:
            task_results[key] = result

    logger.info("Signals gathered for %s", ticker)

    # Step 4 — assemble signals
    return {
        "ticker":        ticker,
        "asset_type":    asset_type,
        "asset_meta":    asset_meta,
        "yfinance":      yfinance_data,
        "fear_greed":    task_results.get('fear_greed', {}),
        "apewisdom":     task_results.get('apewisdom', {}),
        "finnhub":       task_results.get('finnhub', {}),
        "google_trends": task_results.get('google_trends', {}),
        "alpha_vantage": task_results.get('alpha_vantage', {}),
    }
