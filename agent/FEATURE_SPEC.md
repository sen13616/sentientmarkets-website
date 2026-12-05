# Feature Spec: [Feature Name]

## Intent
One sentence — what does this feature do and why does it exist for SentientMarkets users?

## User Story
As a retail investor using SentientMarkets, I want to [action] so that [outcome related to market sentiment or investment decisions].

## Wireframe Description

Describe each screen/state in plain English. This is the layout contract — implementation must match.

- **Above the fold:** What the user sees without scrolling (key content, hierarchy)
- **Layout direction:** Row/column, grid structure (e.g. `240px 1fr` gauge-chart grid)
- **Regions:** What occupies left/right/top/bottom areas within the component or page section
- **Interaction behaviour:** Hover effects, expand/collapse, modals, tab switching, click targets
- **Mobile adaptation:** How the layout reflows at ≤600px (stack columns, hide secondary elements, etc.)

## UI Components

List every new or modified component with its file path. Reference paths from the existing structure:

| Component | File Path | New / Modified |
|-----------|-----------|----------------|
| _Example: QuoteBox_ | `frontend/app/components/stockpage/QuoteBox.tsx` | Modified |
| _Example: MoodCard_ | `frontend/app/components/home/MoodCard.tsx` | Modified |

### Existing components to be aware of:
- **Home page:** `frontend/app/page.tsx` (+ `page.module.css`, `components/home/HeroSearch.tsx`)
- **Root layout:** `frontend/app/layout.tsx`
- **Shared chrome:** `frontend/app/components/shared/{Nav,Footer,TickerTape,Reveal,ScrollToTop,FadeIn,CountUp,NavSearch}.tsx`
- **Homepage sections:** `frontend/app/components/home/{MoodCard,MarketSnapshot,SocialFeed,HeartCanvas,HeroSearch}.tsx`
- **Light stock page (S&P 500, SentimentAPI):** `frontend/app/stock/[ticker]/page.tsx` → `frontend/app/components/stockpage/`
- **S&P 500 breadth page:** `frontend/app/index/[ticker]/page.tsx` → `frontend/app/components/indexpage/`
- **Screener:** `frontend/app/screener/` → `frontend/app/components/screenerpage/`
- **Dark asset page (v1 scorer):** `frontend/app/components/assetpage/` (`AssetPage`, `InsightTabs`, `PriceChart`)
- **Shared chart helpers:** `frontend/app/components/charts/` (`ChartTooltip`, `useDrawIn`, `useCompactChart`)
- **API layer:** `frontend/lib/api.ts` (typed backend client)

### Routes:
- Light, SentimentAPI-backed: `/stock/[ticker]`, `/index/sp500`, `/screener`
- Dark `AssetPage`: `/etf/[ticker]`, `/crypto/[ticker]`, `/commodity/[ticker]`, `/forex/[ticker]`

### Styles:
- `frontend/app/globals.css` — dark design tokens and global styles
- `frontend/app/page.module.css` — home page
- `frontend/app/components/assetpage/{AssetPage,widgets}.module.css` — dark asset page
- `frontend/app/components/{stockpage,indexpage,screenerpage}/*.module.css` — light pages (alongside Tailwind utilities)

## Data Sources

Specify which of SentientMarkets' data sources this feature requires:

| Source | What it provides | FastAPI endpoint |
|--------|-----------------|------------------|
| **yfinance** | Price data, fundamentals, 52-week range, volume | `/api/sentiment/{ticker}` |
| **Alpha Vantage** | News sentiment, RSI | `/api/sentiment/{ticker}` |
| **CNN Fear & Greed** | Market-wide fear/greed index | `/api/home` |
| **Finnhub** | Insider sentiment (MSPR), earnings, company news | `/api/sentiment/{ticker}`, `/api/v2/stock/{ticker}/news` |
| **ApeWisdom** | Reddit trending tickers, mention counts | `/api/home` |
| **Google Trends** | Search interest over time for tickers | `/api/sentiment/{ticker}` |
| **SentimentAPI** (external, proxied) | S&P 500 scores, channels, history, market overview | `/api/v2/stock/{ticker}`, `/api/v2/market/*` |

> Delete rows that don't apply. Add any new endpoints needed.

### New backend routes (if any):
- `POST /api/...` — description
- Redis cache TTL: `___` seconds

## States to Handle

Every component must account for all four states:

| State | Behaviour |
|-------|-----------|
| **Default** | Data loaded successfully; render normally using the tokens of the relevant design document: `docs/design/DESIGN.md` for light pages, `agent/DESIGN_SYSTEM.md` for the dark `AssetPage` |
| **Loading (skeleton)** | Show a skeleton placeholder that matches the shape of the content. No bare spinners. Dark `AssetPage`: follow `agent/DESIGN_SYSTEM.md §9.1`. |
| **Error / Fallback** | Display an explicit "unavailable" message. Never show a blank space, raw error, or broken layout. Dark `AssetPage`: follow `agent/DESIGN_SYSTEM.md §9.2`. |
| **Empty** | Data returned but set is empty (e.g. no news articles). Show contextual empty message (e.g. "No recent news for TICKER"). |

## SentientMarkets Score Display (if applicable)

If this feature displays a score, take the label from the backend rather than re-deriving it in the frontend.

v1 local scorer (`backend/app/services/scorer.py`):

| Score Range | Label |
|-------------|-------|
| below 30 | Bearish |
| 30–44 | Leaning Bearish |
| 45–59 | Neutral |
| 60–74 | Leaning Bullish |
| 75–100 | Bullish |

SentimentAPI-backed pages use the score and label the API returns (`docs/SENTIMENTAPI_CONTRACT.md`).
Use the existing colour helper of the page you are working on; sentiment green/red is for data only.

## Acceptance Criteria

1. Feature works at all three breakpoints: 375px (mobile), 768px (tablet), 1280px (desktop)
2. No existing page content is removed, hidden, or repositioned unless explicitly specified above
3. Loading skeleton appears within 100ms of navigation
4. Error/fallback state shows "Unavailable" — never a blank space or raw error
5. All new API calls go through a FastAPI endpoint with a defined Redis cache TTL
6. FastAPI endpoint returns a structured fallback response if the upstream source is unavailable
7. All numeric values rendered in the surface's mono font (JetBrains Mono on light pages; Geist Mono, `--mono`, on the dark `AssetPage`)
8. Text fonts match the surface (Inter on light pages; Geist, `--sans`, on the dark `AssetPage`)
9. Colours, spacing, and component styles conform to the relevant design document (`docs/design/DESIGN.md`, or `agent/DESIGN_SYSTEM.md` for the dark `AssetPage`)
10. Sentiment indicators use both colour and text label — colour alone is insufficient
11. All interactive elements have `:focus-visible` and `:active` states
12. `npm run build` completes with zero errors
13. No TypeScript errors (`npx tsc --noEmit` passes) and `npm run lint` is clean
14. No existing routes return 404 or throw console errors after this change
15. _(Add feature-specific criteria here)_

## Open Questions

List any ambiguities that need resolving before build starts:

1. ...
