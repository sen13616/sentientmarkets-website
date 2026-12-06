import type {
  Composite,
  DeepAnalysisResponse,
  DeepAnalysisTab,
  HistoryPayload,
  HomeData,
  MoodResponse,
  PriceHistory,
  PricePeriod,
  ScreenerPayload,
  SentimentResponse,
  Sp500Payload,
  StockInsight,
  StockNews,
  StockQuote,
} from './types';

// Single source of truth for the API base — HeroSearch/NavSearch import this
// rather than re-deriving it. 8080 matches the README's local backend port.
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

// External SentimentAPI base. The browser calls its /v1/demo-key mint
// endpoint directly (not through our backend) — the mint's origin-allowlist
// protection checks the browser's Origin header, which a proxy would hide.
export const SENTIMENT_API_BASE =
  process.env.NEXT_PUBLIC_SENTIMENT_API_BASE || 'https://sentimentapi-p.up.railway.app';

/* Module-level memo for the market-wide payloads (home, mood) that several
   components fetch on every mount. Caching the *promise* both dedupes
   concurrent callers and reuses the result across client-side navigations
   (home → stock → home no longer refetches). Failures are evicted so a
   flaky request doesn't poison the window.

   CLIENT-ONLY: every caller today is a client component. If a server
   component ever imports these, this memo becomes a process-wide cache that
   fights Next's own fetch caching — add a bare-fetch server variant instead. */
const _memo: Record<string, { promise: Promise<unknown>; at: number }> = {};

/* Each key is only ever used with one T (one call site per key below), so
   the cached promise for a key always resolves to that key's T. */
function memoized<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = _memo[key];
  if (hit && Date.now() - hit.at < ttlMs) return hit.promise as Promise<T>;
  const entry = { promise: fn(), at: Date.now() };
  _memo[key] = entry;
  entry.promise.catch(() => {
    if (_memo[key] === entry) delete _memo[key];
  });
  return entry.promise;
}

/* A non-2xx backend response. `code` is the backend's machine-readable
   `detail.error` (e.g. 'invalid_ticker', 'screener_building',
   'upstream_unavailable'), or 'unknown_error' when the body had none.

   Only reliable where it is thrown and caught in the same runtime: an
   ApiError thrown by a server component does NOT reach a client error.tsx
   boundary as an ApiError (Next serialises it to a plain Error with a
   digest), so branch on it server-side with `instanceof ApiError`. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

/* Reads the backend's `{detail: {error, message}}` error body. Routes that
   raise a bare string detail (or send no JSON at all) fall back to
   `fallbackMessage` and code 'unknown_error'. */
async function apiErrorFrom(res: Response, fallbackMessage: string): Promise<ApiError> {
  const body: unknown = await res.json().catch(() => ({}));
  const detail = isRecord(body) && isRecord(body.detail) ? body.detail : {};
  return new ApiError(
    typeof detail.message === 'string' ? detail.message : fallbackMessage,
    typeof detail.error === 'string' ? detail.error : 'unknown_error',
    res.status,
  );
}

export async function getSentiment(ticker: string): Promise<SentimentResponse> {
  const res = await fetch(`${API_URL}/api/sentiment/${ticker.toUpperCase()}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) throw await apiErrorFrom(res, `Failed to fetch sentiment for ${ticker}`);
  return res.json();
}

export async function getHomeData(): Promise<HomeData> {
  return memoized('home', 5 * 60_000, async () => {
    const res = await fetch(`${API_URL}/api/home`, {
      next: { revalidate: 900 },
    });
    if (!res.ok) throw new Error('Failed to fetch home data');
    return res.json();
  });
}

async function v2Fetch<T>(path: string): Promise<T> {
  // no-store: the website backend's Redis is the caching layer for the
  // SentimentAPI proxy — double-caching in the Next Data Cache only adds
  // staleness confusion.
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
  if (!res.ok) throw await apiErrorFrom(res, `Request failed: ${path}`);
  return res.json();
}

export async function getStockSentimentV2(ticker: string): Promise<Composite> {
  return v2Fetch(`/api/v2/stock/${encodeURIComponent(ticker.toUpperCase())}`);
}

export async function getStockHistoryV2(ticker: string, days: 7 | 30 | 90): Promise<HistoryPayload> {
  return v2Fetch(`/api/v2/stock/${encodeURIComponent(ticker.toUpperCase())}/history?days=${days}`);
}

export async function getStockInsightV2(ticker: string): Promise<StockInsight> {
  return v2Fetch(`/api/v2/stock/${encodeURIComponent(ticker.toUpperCase())}/insight`);
}

export async function getStockQuoteV2(ticker: string): Promise<StockQuote> {
  return v2Fetch(`/api/v2/stock/${encodeURIComponent(ticker.toUpperCase())}/quote`);
}

export async function getStockNewsV2(ticker: string): Promise<StockNews> {
  return v2Fetch(`/api/v2/stock/${encodeURIComponent(ticker.toUpperCase())}/news`);
}

/* `cache` defaults to 'no-store' (the v2 stock page's overlay always wants
   the backend's copy). The AssetPage chart passes 'default' so its period
   switches keep honouring the backend's Cache-Control max-age, as they did
   when the chart fetched this URL directly. */
export async function getPriceHistory(
  ticker: string,
  period: PricePeriod,
  { cache = 'no-store' }: { cache?: RequestCache } = {},
): Promise<PriceHistory> {
  const res = await fetch(
    `${API_URL}/api/price-history/${encodeURIComponent(ticker.toUpperCase())}?period=${period}`,
    { cache },
  );
  if (!res.ok) throw new Error(`Failed to fetch price history for ${ticker}`);
  return res.json();
}

/* The backend rebuilds the signal payload server-side from the ticker.
   Deliberately no res.ok check: the route soft-fails with a 200, and on a
   non-2xx (rate limit) the body simply has no `content`, which the caller
   treats as "nothing generated yet". A non-JSON body rejects. */
export async function postDeepAnalysis(
  ticker: string,
  tab: DeepAnalysisTab,
): Promise<DeepAnalysisResponse> {
  const res = await fetch(`${API_URL}/api/deep-analysis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticker, tab }),
  });
  return res.json();
}

export async function getScreener(): Promise<ScreenerPayload> {
  return v2Fetch('/api/v2/market/screener');
}

export async function getMarketSp500(): Promise<Sp500Payload> {
  return v2Fetch('/api/v2/market/sp500');
}

export async function getMood(): Promise<MoodResponse> {
  return memoized('mood', 15 * 60_000, async () => {
    const res = await fetch(`${API_URL}/api/mood`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error('Failed to fetch mood');
    return res.json();
  });
}
