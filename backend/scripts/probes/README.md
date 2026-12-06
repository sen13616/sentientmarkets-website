# Data-source probes

Standalone scripts that call each upstream data source the local v1 scorer uses
(`backend/app/services/sources/`) and print the raw responses. Use them to check
that a provider is reachable and that its response shape has not changed.

They are **not tests**: they hit live APIs, so they are named `probe_*.py` and
live outside `tests/`, which keeps pytest from ever collecting them.

## Running

Use the backend venv (the probes only need packages already in
`backend/requirements.txt`):

```bash
cd backend
.venv/bin/python scripts/probes/probe_fear_greed.py
```

| Probe | Source | Needs a key in `backend/.env` |
|-------|--------|-------------------------------|
| `probe_alpha_vantage.py` | Alpha Vantage (quote, daily series, overview, news sentiment, RSI) | `ALPHA_VANTAGE_API_KEY` |
| `probe_finnhub.py` | Finnhub (news, social and insider sentiment, earnings, filings, quote) | `FINNHUB_API_KEY` |
| `probe_apewisdom.py` | ApeWisdom (Reddit mentions) | no |
| `probe_fear_greed.py` | CNN Fear & Greed | no |
| `probe_google_trends.py` | Google Trends via pytrends | no |
| `probe_yfinance.py` | yfinance | no |

Each probe loads `backend/.env` itself, so it works from any directory. All but
`probe_yfinance.py` also save a copy of their output to `scripts/probes/output/`
(gitignored). Alpha Vantage and Finnhub free tiers are rate-limited; the probes
sleep between calls and each run spends real quota.
