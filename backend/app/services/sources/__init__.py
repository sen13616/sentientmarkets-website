"""
Upstream data-source clients (yfinance, Finnhub, Alpha Vantage, ApeWisdom,
CNN Fear & Greed, Google Trends, ticker search).

Primarily the inputs of the v1 local scorer (services/aggregator.py), but a
few helpers are shared outside it: yfinance.get_quote / get_market_indices and
finnhub.get_company_news also serve the /api/v2/* routes, and home.py /
mood.py read the market-wide feeds directly.
"""
