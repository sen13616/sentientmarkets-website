# SentientMarkets — Agent Pre-Completion Checklist

Before marking any feature done, verify every item below.

The site has two visual systems. Work out which one the change belongs to first:

- **Light** (homepage, `/stock`, `/index/sp500`, `/screener`, `/api-access`, content pages):
  follow [`docs/design/DESIGN.md`](../docs/design/DESIGN.md).
- **Dark `AssetPage`** (`/etf`, `/crypto`, `/commodity`, `/forex`): follow
  [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) for structure, and the token values in
  `frontend/app/globals.css` (see the scope note at the top of that document).

---

## Build & Type Safety
- [ ] `npm run build` passes with zero errors
- [ ] No TypeScript errors (`npx tsc --noEmit` clean)
- [ ] `npm run lint` (ESLint CLI) reports no new errors
- [ ] No `any` types introduced without justification
- [ ] Backend changes: `.venv/bin/python -m pytest tests/ -q` passes (from `backend/`)

## Responsiveness
- [ ] Tested at **375px** (mobile)
- [ ] Tested at **768px** (tablet)
- [ ] Tested at **1280px** (desktop)
- [ ] Layout does not overflow or collapse at any breakpoint

## State Handling
- [ ] **Loading state** implemented as a skeleton that matches the shape of the content it replaces, no bare spinners (dark: `DESIGN_SYSTEM.md §9.1`; light: `surface-strong` shimmer blocks per `docs/design/DESIGN.md`)
- [ ] **Error / fallback state** implemented: an explicit "unavailable" message, never blank space or a raw error (dark: `DESIGN_SYSTEM.md §9.2`)
- [ ] **Empty state** implemented where applicable — contextual message, not blank

## Data Integrity
- [ ] No hardcoded dummy data in committed code
- [ ] No existing page content removed or hidden unless explicitly specified in the feature spec
- [ ] All numeric values sourced from the API, not static placeholders

## Backend & Caching (FastAPI + Redis)
- [ ] Every new API call has a Redis cache TTL explicitly set
- [ ] Every new FastAPI endpoint returns a structured fallback response if the upstream source (SentimentAPI, yfinance, Alpha Vantage, CNN Fear & Greed, Finnhub, ApeWisdom, Google Trends) is unavailable
- [ ] Cache TTL is appropriate for the data freshness requirement
- [ ] New public routes are rate-limited (`services/ratelimit.py`), and error-ish 200 responses set `Cache-Control: no-store`

## Design Conformance
- [ ] The change follows the design document for its surface (see the top of this file)
- [ ] Colours come from that system's tokens — no new one-off hex values
- [ ] Dark `AssetPage` only: surfaces use `--bg` (page), `--surface` (cards), `--surface-2` (elevated); borders use `--line` (card edges) or `--line-soft` (row dividers); clickable cards use the `--surface-hov` hover overlay
- [ ] Spacing follows the scale of the relevant design document

## Typography
- [ ] Light pages: Inter for text, JetBrains Mono for every number (prices, percentages, scores, volumes)
- [ ] Dark `AssetPage`: Geist (`var(--sans)`) for UI text; Geist Mono (`var(--mono)`) for numbers, tags, badges and section labels; `var(--serif)` for the display ticker
- [ ] Font sizes and weights match the type scale of the relevant design document

## Sentiment Score Display
- [ ] Labels come from the backend, not from a frontend threshold table:
  - v1 local scorer (`backend/app/services/scorer.py`): below 30 Bearish · 30–44 Leaning Bearish · 45–59 Neutral · 60–74 Leaning Bullish · 75 and above Bullish
  - SentimentAPI pages: use the label and score the API returns (`docs/SENTIMENTAPI_CONTRACT.md`)
- [ ] Sentiment green/red is used only for data, and matches the existing colour helper on that page
- [ ] Score value rendered in the page's mono font

## Accessibility
- [ ] All interactive elements have a visible `:focus-visible` state — not relying on browser defaults
- [ ] Buttons and cards have an `:active` pressed state
- [ ] Colour is not the only way to convey sentiment — text labels accompany green/red/amber indicators
- [ ] Icon-only buttons have `aria-label`
- [ ] Form inputs have `aria-label` or associated `<label>`

## No Regressions
- [ ] No existing routes return 404 or throw a console error after this change
- [ ] Adjacent pages/components not modified by this feature still render correctly
- [ ] No new console warnings or errors in browser devtools

## Final Checks
- [ ] No `console.log` or debug statements left in committed code
- [ ] Styles follow the convention of the surrounding code (the codebase uses both Tailwind utilities and CSS modules) — no global class leaks
- [ ] New components sit with the components of the page they belong to (`frontend/app/components/<page>/`)
