# SentientMarkets (TheMarketMood.ai)

A market-sentiment website that puts a **0–100 mood score** on tradeable assets
and wraps it in AI-written commentary. The score is always **deterministic** — a
large language model (Claude Haiku) is used **only** to explain numbers, never
to produce or adjust them.

The site runs on **two scoring engines**:

| Engine | Covers | Powers |
|--------|--------|--------|
| **SentimentAPI** (external service, proxied by this backend) | S&P 500 equities (502 names) | Light stock page, S&P 500 breadth page, screener, market overview |
| **Local v1 scorer** (in this repo) | Anything yfinance knows — stocks, ETFs, indices, crypto, commodities, forex | Dark `AssetPage` for non-S&P assets, homepage search previews |

## Architecture

```
                         ┌──────────────────────────── Next.js 16 (Vercel) ───────────────────────────┐
                         │  /stock/[t]   /index/sp500   /screener   │  /etf /crypto /commodity      │
                         │  (light, SentimentAPI-backed)            │  /forex /index… (dark AssetPage)│
                         └───────────────┬──────────────────────────┴──────────────┬────────────────┘
                                         │ /api/v2/*                               │ /api/sentiment, /api/deep-analysis
                         ┌───────────────▼─────────────── FastAPI (Railway) ───────▼────────────────┐
                         │  sentiment_api.py  ── Redis-first proxy ──▶  SentimentAPI (pro key)      │
                         │  screener.py       ── 15-min sweep of all 502 tickers → one Redis blob    │
                         │  aggregator.py + scorer.py ── local v1 scorer (yfinance, AV, Reddit, …)   │
                         │  mood.py           ── hourly market mood (Claude picks one emotion word)  │
                         │  Redis: cache · rate limits      singleflight: in-process coalescing      │
                         └───────────────────────────────────────────────────────────────────────────┘
```

The browser never talks to SentimentAPI with the pro key — every v2 call goes
through this backend, where it is Redis-cached (the pro tier allows 120 req/60 s).
The one exception is the `/api-access` page, which calls SentimentAPI's public
`/v1/demo-key` mint endpoint directly from the browser (see `docs/specs/API_ACCESS_PAGE.md`).

### 1. SentimentAPI path (S&P 500 equities)

SentimentAPI scores each ticker across four channels — **market, narrative,
influencer, macro** — on a 15-minute tick during market hours (30 min off-hours).
Its contract is documented in `docs/SENTIMENTAPI_CONTRACT.md`.

- `services/sentiment_api.py` — async client; caches universe (24h), sentiment
  (15 min), history (30 min), and market overview (15 min, negative-cached when
  unavailable).
- `api/routes/stock_v2.py` — composes the stock page payload: score, 90-day
  history, sector rank/average, universe and own-history percentiles, 7-day
  stability (σ), and pressure summary. Also serves history, a Claude one-line
  insight (cached per tick), quote (yfinance), and company news (Finnhub).
- `services/screener.py` — upstream has no bulk endpoint, so a scheduled sweep
  walks the universe in paced batches and writes one composed blob
  (`sapi:screener`). Only complete sweeps overwrite it.
- `api/routes/market_v2.py` — S&P 500 breadth/dispersion payload (no index-level
  sentiment score — the page is built from constituents).
- `services/sentiment_stats.py`, `services/market_stats.py` — pure, unit-tested
  derived statistics.

**Fallback boundary:** a ticker outside the universe returns
`{"in_universe": false}` (with `Cache-Control: no-store`) and the frontend
renders a "not covered" page; an upstream outage returns 503 and renders an
"unavailable" page. In-universe tickers with no score yet still get the full
page with pending states.

### 2. Local v1 scorer (all other assets)

```
ticker ─▶ aggregator.gather_signals()
          yfinance first (detects asset type), then concurrently:
          Fear & Greed · ApeWisdom (Reddit) · Finnhub · Google Trends
          then Alpha Vantage (sequential — strict rate limit)
       ─▶ scorer.score_sentiment()
          7 sub-scores → redistribute missing weight → weighted sum
          → Fear & Greed nudge (±4 max) → label + confidence
          → Claude writes summary / bull / bear / what-to-watch
```

| Signal | Weight | Source |
|--------|-------:|--------|
| News sentiment | 25% | Alpha Vantage |
| Reddit momentum | 20% | ApeWisdom |
| Analyst consensus | 15% | yfinance |
| Price momentum (1-mo return) | 15% | yfinance |
| RSI-14 | 10% | Alpha Vantage |
| Google Trends interest | 10% | pytrends |
| Volume anomaly | 5% | yfinance |

Sources are filtered by asset type (Fear & Greed: stocks/ETFs/indices; Reddit:
stocks/ETFs/crypto; Finnhub insider/earnings: stocks; Google Trends: all but
forex). **Labels:** Bearish · Leaning Bearish · Neutral · Leaning Bullish ·
Bullish. **Confidence:** ≥6 signals high · ≥4 medium · else low.

A cold v1 request takes many seconds, so `services/singleflight.py` coalesces
concurrent misses into one computation, and `services/sentiment_service.py`
rejects malformed/unknown tickers before the fan-out (negative-cached for 1h).

### 3. Market mood

`services/mood.py` runs hourly: it gathers macro signals (index levels, Fear &
Greed, trending tickers, market news, the SentimentAPI S&P 500 overview) and has
Claude pick one emotion from a fixed vocabulary plus a rationale. The accent
color is derived server-side. The last 5 readings are kept in `mood:history`.

### Cross-cutting

- **Caching** — Redis is the authoritative cache (`services/cache.py`). Middleware
  in `main.py` adds browser `Cache-Control` headers per route, at a fraction of
  the Redis TTL. Routes returning error-ish 200s set `no-store` explicitly.
- **Rate limiting** — per-IP fixed windows in Redis (`services/ratelimit.py`),
  failing open if Redis is down: deep-analysis 10/min, v1 sentiment and v2
  insight 20/min, search 60/min, contact 5/hour, everything else 120/min.
- **Schedulers** (APScheduler, started in `main.py`'s lifespan) — mood every
  60 min, screener every 15 min; both also run once at startup.
- **CORS** — static origin list (`CORS_ORIGINS` or defaults in `config.py`) plus a
  regex for this account's Vercel preview deploys. No credentials.

## Project layout

```
backend/                     FastAPI service
  app/
    main.py                  app, CORS, cache headers, rate limits, routers, schedulers
    config.py                settings / env vars
    api/routes/              health · sentiment · deep_analysis · home · search · mood ·
                             price_history · stock_v2 · market_v2 · contact
    services/
      sentiment_api.py       SentimentAPI client (Redis-first)
      screener.py            scheduled S&P 500 sweep
      sentiment_stats.py     per-ticker derived stats (percentiles, σ, gaps)
      market_stats.py        breadth/dispersion stats
      aggregator.py          v1 concurrent signal collection
      scorer.py              v1 deterministic scoring + Claude narrative
      sentiment_service.py   v1 sentiment builder (invalid-ticker fast path)
      mood.py                hourly market mood
      singleflight.py        request coalescing for cold-cache misses
      ratelimit.py           per-IP rate limiting
      cache.py               Redis helpers
      sources/               one module per data provider (yfinance, alpha_vantage,
                             apewisdom, fear_greed, finnhub, google_trends, search)
  tests/                     pytest suite (no Redis/network needed)
  scripts/probes/            standalone probe_*.py scripts that hit each live data source
  requirements.in            direct dependencies (pip-compile → requirements.txt)
  requirements-dev.in        dev/test tooling (pip-compile → requirements-dev.txt)
frontend/                    Next.js 16 (App Router, TypeScript, Tailwind + CSS modules)
  app/
    page.tsx                 homepage (search, mood card, snapshot, social feed, heart canvas)
    stock/[ticker]/          light SentimentAPI stock page
    index/[ticker]/          S&P 500 breadth page (only /index/sp500 exists)
    screener/                S&P 500 screener
    etf|crypto|commodity|forex/[ticker]/   dark AssetPage (v1 scorer)
    api-access/              demo-key flow, quickstart, contact form
    technology|about|faq|contact|privacy|terms/
    components/              shared/ (Nav, Footer, …), home/, charts/, assetpage/ (dark AssetPage),
                             stockpage/, indexpage/, screenerpage/
  lib/api.ts                 typed backend client
  lib/types.ts               response types for every backend route
  proxy.ts                   S&P 500 alias 308s, removed-index 404s
docs/
  SENTIMENTAPI_CONTRACT.md   SentimentAPI contract
  API_CHANGES.md             SentimentAPI change log
  design/DESIGN.md           current light design system (source of truth)
  specs/API_ACCESS_PAGE.md   /api-access demo-key + contact spec
  specs/MARKET_OVERVIEW.md   market overview feature spec
  notes/PRELAUNCH_NOTES.md   archived pre-launch findings and status
agent/                       agent pre-completion checklist, feature-spec template,
                             v1 dark-theme design system (AssetPage only)
```

## API

All routes are under `/api` and per-IP rate-limited.

| Method | Route | Description |
|--------|-------|-------------|
| `GET`  | `/api/health` | Health check |
| `GET`  | `/api/v2/stock/{ticker}` | Composite stock payload (SentimentAPI + derived context) |
| `GET`  | `/api/v2/stock/{ticker}/history?days=7\|30\|90` | Score history with gap segmentation |
| `GET`  | `/api/v2/stock/{ticker}/insight` | Claude 2–3 sentence interpretation (cached per tick) |
| `GET`  | `/api/v2/stock/{ticker}/quote` | Lightweight price quote (yfinance) |
| `GET`  | `/api/v2/stock/{ticker}/news` | Company news (Finnhub) |
| `GET`  | `/api/v2/market/screener` | Swept screener blob (served from Redis only) |
| `GET`  | `/api/v2/market/sp500` | S&P 500 breadth/dispersion payload |
| `GET`  | `/api/sentiment/{ticker}` | v1 local score + signals + narrative |
| `POST` | `/api/deep-analysis` | v1 per-tab expanded narrative (signals rebuilt server-side) |
| `GET`  | `/api/price-history/{ticker}` | Price history series |
| `GET`  | `/api/home` | Homepage payload (Fear & Greed, trending, news, indices) |
| `GET`  | `/api/mood` | Overall market mood |
| `GET`  | `/api/search?q=` | Ticker search (yfinance) |
| `POST` | `/api/contact` | Contact form → email via Resend (honeypot-protected) |

## Running locally

### Backend (Python 3.12)

Expects a reachable Redis. Caching and rate limiting fail open without it, but
the screener blob and SentimentAPI caches live there, so v2 pages degrade.

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then fill in the keys
uvicorn app.main:app --reload --reload-dir app --port 8080
```

Environment variables: copy `backend/.env.example` to `backend/.env`. The
template is the source of truth; for reference, the variables are:

```
# Local v1 scorer + narratives
ALPHA_VANTAGE_API_KEY=
FINNHUB_API_KEY=
ANTHROPIC_API_KEY=

# External SentimentAPI (docs/SENTIMENTAPI_CONTRACT.md)
SENTIMENT_API_BASE_URL=https://sentimentapi-p.up.railway.app
PRO_API_KEY=                # pro Bearer key — server-side only; v2 routes 503 without it

# Contact form (Resend)
RESEND_API_KEY=
RESEND_FROM=onboarding@resend.dev
CONTACT_INBOX_EMAIL=

REDIS_URL=redis://localhost:6379
ENVIRONMENT=development
CORS_ORIGINS=               # comma-separated; empty = default deployed origins
```

Tests (the test tooling lives in `requirements-dev.txt`, which includes the runtime requirements):

```bash
cd backend
pip install -r requirements-dev.txt
.venv/bin/python -m pytest tests/ -q
```

Dependencies are managed with [pip-tools](https://pip-tools.readthedocs.io/).
Do not edit `requirements.txt` by hand: change `backend/requirements.in` and
regenerate the lockfiles:

```bash
pip-compile --strip-extras requirements.in -o requirements.txt
pip-compile --strip-extras requirements-dev.in -o requirements-dev.txt
# bump a single package: add --upgrade-package <name>
```

`backend/scripts/probes/` holds standalone `probe_*.py` scripts that call each
live data source; see its README.

### Frontend (Next.js 16, Node ≥ 20.9)

Dev and build run on Turbopack.

```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev          # http://localhost:3000
npm run lint         # ESLint CLI
npm run check        # tsc --noEmit + ESLint (what CI runs; next build no longer lints)
```

Environment variables: copy `frontend/.env.local.example` to
`frontend/.env.local`. The template is the source of truth; for reference:

```
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_SENTIMENT_API_BASE=https://sentimentapi-p.up.railway.app   # demo-key mint
NEXT_PUBLIC_API_ACCESS_LIVE=false   # true enables the live demo-key flow on /api-access
```

## Deployment

- **Backend** — Railway; `Procfile` runs `uvicorn app.main:app` on `$PORT`
  (`runtime.txt` pins Python 3.12). Redis should be co-located in the same
  region (see `docs/notes/PRELAUNCH_NOTES.md`). Set `CORS_ORIGINS` to the
  production frontend domains.
- **Frontend** — Vercel; point `NEXT_PUBLIC_API_URL` at the deployed backend.
  Preview deploys are allowed by the CORS regex in `main.py`, which is pinned to
  the Vercel account slug.

## Tech stack

**Backend:** FastAPI · APScheduler · Redis · httpx · Anthropic (Claude Haiku) ·
yfinance · pytrends · pandas/numpy · Resend
**Frontend:** Next.js 16 · React 19 · TypeScript · Tailwind CSS + CSS modules ·
Chart.js · Framer Motion
