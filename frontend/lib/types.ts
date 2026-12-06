/* Response types for the FastAPI backend (backend/app/api/routes/*).

   Hand-written from the route/service code and real payloads — the backend
   has no response models, so nothing enforces these. When a route's payload
   changes, change the type here in the same commit.

   Conventions:
   - `T | null`  — the key is always present; the backend sends JSON null
     when the value is unknown (yfinance `.get()` misses, NaN → null, …).
   - `key?:`     — the backend can omit the key entirely.
   - `Partial<T>` on a section — the source behind it degrades to `{}` on
     failure, so every field may be missing. `T` describes the healthy shape.

   View-model types (filters, presets, chart points) stay next to the
   components that own them in app/components/<page>/types.ts. */

// ─────────────────────────────────────────────────────────────────────────────
// Errors
// ─────────────────────────────────────────────────────────────────────────────

/* Structured error body the backend raises as HTTPException(detail={...}).
   Older routes raise a bare string detail instead; lib/api.ts handles both. */
export interface ApiErrorDetail {
  error?: string;
  message?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// v1 — GET /api/sentiment/{ticker}  (local scorer; renders AssetPage)
// services/sentiment_service.py → aggregator.py → scorer.py, sources/*.py
// ─────────────────────────────────────────────────────────────────────────────

export type AssetType = 'stock' | 'etf' | 'index' | 'crypto' | 'commodity' | 'forex';

/* sources/yfinance.py detect_asset_type(). The capability flags are always
   set together; the trailing fields are only set for some asset types. */
export interface AssetMeta {
  quote_type_raw: string;
  is_24h: boolean;
  has_fundamentals: boolean;
  has_analyst: boolean;
  has_institutional: boolean;
  has_insider: boolean;
  has_earnings: boolean;
  has_reddit: boolean;
  has_fear_greed: boolean;
  has_index_comparison: boolean;
  /** forex, crypto */
  base_currency?: string;
  /** forex, crypto */
  quote_currency?: string;
  /** forex, crypto, index */
  display_name?: string;
  /** forex only */
  price_decimals?: number;
  /** forex only */
  pip_value?: number;
}

export type SubScoreKey =
  | 'news_sentiment'
  | 'reddit_momentum'
  | 'analyst_consensus'
  | 'price_momentum'
  | 'rsi'
  | 'google_trends'
  | 'volume_anomaly';

export interface SubScore {
  /** 0-100, null when the signal is unavailable */
  score: number | null;
  /** Normalised weight (0-1) after redistributing unavailable signals */
  weight: number;
  available: boolean;
}

export interface AiInsights {
  summary: string;
  bull_case: string | null;
  bear_case: string | null;
  what_to_watch: string | null;
}

export interface PriceData {
  current_price: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  previous_close: number | null;
  change: number | null;
  change_percent: number | null;
  volume: number | null;
  average_volume: number | null;
  pre_market_price: number | null;
  post_market_price: number | null;
  post_market_change_percent: number | null;
  week_52_high: number | null;
  week_52_low: number | null;
  day_range: string | null;
  week_52_range: string | null;
}

export interface Fundamentals {
  market_cap: number | null;
  pe_ratio_trailing: number | null;
  pe_ratio_forward: number | null;
  eps_trailing: number | null;
  eps_forward: number | null;
  revenue_ttm: number | null;
  /** Fraction (0.117 = 11.7%) */
  revenue_growth: number | null;
  earnings_growth: number | null;
  profit_margin: number | null;
  operating_margin: number | null;
  gross_margin: number | null;
  return_on_equity: number | null;
  return_on_assets: number | null;
  /** Percent as yfinance reports it (84.3 = 0.843 ratio) */
  debt_to_equity: number | null;
  current_ratio: number | null;
  free_cash_flow: number | null;
  /** Fraction */
  dividend_yield: number | null;
  beta: number | null;
  book_value: number | null;
  price_to_book: number | null;
  price_to_sales: number | null;
  /** NOT EMITTED by the current backend. AssetPage still reads it for a
      header badge; kept optional so that read stays type-checked. */
  sector?: string | null;
}

export interface EarningsSurprise {
  /** ISO date (Finnhub `period`) */
  period: string | null;
  actual: number | null;
  estimate: number | null;
  surprise_percent: number | null;
}

export interface AnalystData {
  consensus: string | null;
  /** 1 (strong buy) – 5 (strong sell) */
  mean_score: number | null;
  number_of_analysts: number | null;
  /** Per-grade counts are always null today (yfinance doesn't supply them) */
  strong_buy: number | null;
  buy: number | null;
  hold: number | null;
  sell: number | null;
  strong_sell: number | null;
  price_target_mean: number | null;
  price_target_high: number | null;
  price_target_low: number | null;
  price_target_median: number | null;
  upside_to_target_percent: number | null;
  /** From Finnhub; [] when Finnhub didn't run or failed */
  earnings_surprises: EarningsSurprise[];
  /** NOT EMITTED by the current backend — legacy aliases AssetPage falls
      back to after the price_target_* fields. */
  mean_target?: number | null;
  low_target?: number | null;
  median_target?: number | null;
  high_target?: number | null;
}

export interface TechnicalIndicators {
  /** From Alpha Vantage; null without a key or when rate-limited */
  rsi_14: number | null;
  rsi_signal: string | null;
  five_day_ma: number | null;
  twenty_day_ma: number | null;
  fifty_day_ma: number | null;
  two_hundred_day_ma: number | null;
  price_vs_5d_ma_percent: number | null;
  price_vs_20d_ma_percent: number | null;
  price_vs_50d_ma_percent: number | null;
  price_vs_200d_ma_percent: number | null;
  one_month_return: number | null;
  /** Always null today */
  macd: number | null;
  macd_signal: number | null;
  macd_histogram: number | null;
}

/* Alpha Vantage article, filtered to relevance >= 0.75 for the ticker. */
export interface SentimentArticle {
  title: string | null;
  source: string | null;
  published_at: string | null;
  /** -1 … +1 */
  sentiment_score: number;
  /** Alpha Vantage label, e.g. "Somewhat-Bullish" */
  sentiment_label: string | null;
  relevance_score: number;
  url: string | null;
}

export interface NewsSentiment {
  source: string;
  articles_analyzed: number;
  average_sentiment_score: number | null;
  average_sentiment_label: string | null;
  bullish_count: number;
  neutral_count: number;
  bearish_count: number;
  articles: SentimentArticle[];
  /** NOT EMITTED by the current backend — AssetPage prefers it over its own
      derived tag when present. */
  overall_sentiment?: string | null;
}

export type RankDirection = 'up' | 'down' | 'stable';
export type MomentumSignal = 'Rising' | 'Falling' | 'Stable';

/* sources/apewisdom.py get_apewisdom_data(). */
export interface RedditSentiment {
  source: string;
  current_rank: number | null;
  rank_24h_ago: number | null;
  rank_change: number | null;
  rank_change_direction: RankDirection | null;
  mentions_24h: number | null;
  mentions_24h_ago: number | null;
  mention_change_percent: number | null;
  upvotes_24h: number | null;
  momentum_signal: MomentumSignal | null;
}

export interface SearchTrends {
  source: string;
  current_interest: number | null;
  interest_7d_ago: number | null;
  interest_change_percent: number | null;
  trend_direction: string | null;
  related_rising_queries: string[] | null;
}

/* sources/finnhub.py — `{}` when Finnhub returned no insider records. */
export interface InsiderSentiment {
  source: string;
  latest_mspr: number | null;
  /** "YYYY-MM" */
  latest_month: string | null;
  latest_change: number | null;
  signal: 'Net Buying' | 'Net Selling' | 'Neutral';
  history: { year: number | null; month: number | null; mspr: number | null; change: number | null }[];
}

export interface SocialSentiment {
  /** null when the ticker isn't on ApeWisdom or the asset type skips Reddit */
  reddit: RedditSentiment | null;
  search_trends: SearchTrends | null;
  /** null when Finnhub didn't run (non-stocks); `{}` when it had no records */
  insider_sentiment: Partial<InsiderSentiment> | null;
}

export interface InstitutionalHolder {
  holder: string | null;
  percent_held: number | null;
  shares: number | null;
  change_percent: number | null;
}

export interface InstitutionalData {
  source: string;
  percent_held_by_institutions: number | null;
  percent_held_by_insiders: number | null;
  short_ratio: number | null;
  short_percent_of_float: number | null;
  shares_short: number | null;
  shares_short_prior_month: number | null;
  short_interest_change_percent: number | null;
  top_holders: InstitutionalHolder[];
}

export type FearGreedSubKey =
  | 'market_momentum'
  | 'stock_price_strength'
  | 'stock_price_breadth'
  | 'put_call_ratio'
  | 'market_volatility'
  | 'junk_bond_demand'
  | 'safe_haven_demand';

/* sources/fear_greed.py — CNN Fear & Greed index. */
export interface FearGreed {
  source: string;
  score: number | null;
  label: string | null;
  previous_close: number | null;
  one_week_ago: number | null;
  one_month_ago: number | null;
  one_year_ago: number | null;
  trend: 'Rising' | 'Falling' | 'Stable' | null;
  sub_indicators: Record<FearGreedSubKey, { score: number | null; label: string | null }>;
}

/* sources/yfinance.py get_price_history(). The three series are positional
   against `dates`. Also the body of GET /api/price-history/{ticker}. */
export interface PriceHistory {
  ticker: string;
  index_ticker: string;
  index_name: string;
  /** yfinance period string: "1mo" | "3mo" | "6mo" | "1y" */
  period: string;
  dates: string[];
  stock_returns: number[];
  index_returns: number[];
  stock_prices: number[];
  index_prices: number[];
  period_return_stock: number | null;
  period_return_index: number | null;
}

export type PricePeriod = '1M' | '3M' | '6M' | '1Y';

/* Full v1 payload. The first block is always present. Everything after it is
   missing when the scorer hits its exception fallback (scorer.py returns a
   bare neutral payload), which is why AssetPage defaults every section. */
export interface SentimentResponse {
  ticker: string;
  market_mood_score: number;
  market_mood_label: string;
  market_mood_confidence: 'high' | 'medium' | 'low';
  /** `{}` on the scorer fallback */
  sub_scores: Partial<Record<SubScoreKey, SubScore>>;
  signals_available: number;
  signals_total: number;
  ai_insights: AiInsights;

  asset_type?: AssetType;
  asset_meta?: Partial<AssetMeta>;
  company_name?: string | null;
  /** Always null today: scorer.py reads price_data.exchange, which yfinance.py never sets */
  exchange?: string | null;
  generated_at?: string;
  data_freshness?: {
    price: string;
    news: string;
    social: string;
    insider: string;
    fear_greed: string;
  };
  price_data?: PriceData | null;
  fundamentals?: Fundamentals | null;
  analyst_data?: Partial<AnalystData>;
  technical_indicators?: Partial<TechnicalIndicators>;
  /** `{}` when Alpha Vantage failed or was rate-limited */
  news_sentiment?: Partial<NewsSentiment> | null;
  social_sentiment?: SocialSentiment;
  institutional_data?: InstitutionalData | null;
  /** null for asset types without Fear & Greed, or when CNN failed */
  fear_and_greed?: FearGreed | null;
  /** `{}` when yfinance history failed */
  price_history?: Partial<PriceHistory> | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// v1 — POST /api/deep-analysis
// ─────────────────────────────────────────────────────────────────────────────

export type DeepAnalysisTab = 'summary' | 'bull' | 'bear' | 'watch';

/* The route soft-fails with a 200 + apology text in `content`. Non-2xx bodies
   (429 rate limit, 422 validation) are `{detail: ...}` and carry neither
   field — callers read `content` without checking the status, so both are
   optional here. */
export interface DeepAnalysisResponse {
  tab?: DeepAnalysisTab;
  content?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// v1 — GET /api/home
// ─────────────────────────────────────────────────────────────────────────────

/* sources/apewisdom.py get_trending_tickers(). rank/ticker/mentions/upvotes
   come straight from ApeWisdom and are typed as always present (they are in
   every observed payload); the fields derived from 24h-ago values are null
   for tickers that are new to the board. */
export interface TrendingTicker {
  rank: number;
  ticker: string;
  name: string;
  mentions: number;
  upvotes: number;
  rank_24h_ago: number | null;
  mentions_24h_ago: number | null;
  rank_change: number | null;
  rank_change_direction: RankDirection | null;
  mention_change_percent: number | null;
  momentum_signal: MomentumSignal | null;
}

/* Finnhub headline (sources/finnhub.py _map_news). Shared by the homepage
   macro feed and GET /api/v2/stock/{ticker}/news. */
export interface NewsHeadline {
  title: string;
  source: string | null;
  published_at: string | null;
  description: string | null;
  url: string | null;
}

export interface MacroNews {
  source: string;
  total_results: number;
  articles: NewsHeadline[];
}

export type MarketIndexKey = 'sp500' | 'nasdaq' | 'dow' | 'vix';

export interface MarketIndex {
  symbol: string;
  name: string;
  price: number | null;
  change: number | null;
  change_percent: number | null;
}

/* Each section is `{}` / `[]` when its source failed. */
export interface HomeData {
  /** Present (true) only on a Redis cache hit */
  cached?: boolean;
  generated_at: string;
  fear_and_greed: Partial<FearGreed>;
  trending_tickers: TrendingTicker[];
  macro_news: Partial<MacroNews>;
  market_indices: Partial<Record<MarketIndexKey, MarketIndex>>;
}

// ─────────────────────────────────────────────────────────────────────────────
// v1 — GET /api/mood
// ─────────────────────────────────────────────────────────────────────────────

/* Appended only for successfully generated moods (never the fallback), so
   the LLM-schema fields are always set. */
export interface MoodHistoryEntry {
  emotion: string;
  accent_color: string;
  timestamp: string | null;
  intensity: number;
}

export interface MoodResponse {
  emotion: string;
  rationale: string;
  /** 1-10 */
  intensity: number;
  key_signals: string[];
  /** "red" | "amber" | "gray" | "blue" | "green" — derived server-side from the emotion */
  accent_color: string;
  timestamp: string | null;
  /** The signal snapshot the mood was generated from (services/mood.py).
      Absent on the fallback mood. Not consumed by the UI, so left opaque. */
  snapshot?: Record<string, unknown>;
  /** Last ≤5 moods, oldest first */
  history: MoodHistoryEntry[];
}

// ─────────────────────────────────────────────────────────────────────────────
// v1 — GET /api/search?q=
// ─────────────────────────────────────────────────────────────────────────────

export interface SearchResult {
  ticker: string;
  /** "EUR/USD", "BTC/USD"; same as ticker for other asset types */
  display_ticker: string;
  name: string;
  /** Raw yfinance quoteType, e.g. "EQUITY" */
  type: string;
  asset_type: AssetType;
  exchange: string | null;
}

export interface SearchResponse {
  cached?: boolean;
  query: string;
  results: SearchResult[];
}

// ─────────────────────────────────────────────────────────────────────────────
// v2 — /api/v2/stock/*  (SentimentAPI proxy; renders StockSentimentPage)
// api/routes/stock_v2.py, services/sentiment_stats.py,
// docs/SENTIMENTAPI_CONTRACT.md for the upstream `sentiment` object
// ─────────────────────────────────────────────────────────────────────────────

export type Channel = 'market' | 'narrative' | 'influencer' | 'macro';

export type SubIndices = Record<Channel, number | null>;

export type Driver = {
  signal: string;
  description: string;
  direction: string;
  magnitude: number;
  source_layer: string;
};

/* Upstream pro-tier sentiment object, passed through as-is (plus the three
   Phase-0 fields the proxy forces to explicit null when upstream omits them). */
export type SentimentFull = {
  score: number | null;
  score_raw: number | null;
  score_change_1d: number | null;
  score_change_1d_pct: number | null;
  label: string | null;
  confidence: number | null;
  ema_obs_count: number | null;
  sub_indices: SubIndices;
  missing_layers: string[];
  divergence: string | null;
  top_drivers: Driver[];
  explanation: string | null;
  timestamp: string;
  cache_age_seconds: number | null;
  market_hours: { is_open: boolean } | null;
};

/* GET /api/v2/stock/{ticker}. Not-covered tickers get only
   `{ticker, in_universe: false}`; everything else is present when
   in_universe is true (sentiment is null until the ticker is first scored). */
export type Composite = {
  ticker: string;
  in_universe: boolean;
  meta?: { name: string | null; sector: string | null; sector_etf: string | null };
  sentiment?: SentimentFull | null;
  context?: {
    universe_percentile: number | null;
    universe_size: number;
    own_history_percentile: number | null;
    sector_rank: number | null;
    sector_size: number | null;
    sector_average: number | null;
    sector_delta: number | null;
  };
  stability?: { sigma_7d: number | null; label: string | null };
  pressure?: { current_gap: number | null; mean_7d: number | null; reads_as: string | null };
};

export type HistoryPoint = {
  t: string;
  score: number | null;
  score_raw: number | null;
  confidence: number | null;
  sub: Partial<SubIndices>;
  missing_layers: string[];
};

/* GET /api/v2/stock/{ticker}/history?days= */
export type HistoryPayload = {
  ticker: string;
  days: 7 | 30 | 90;
  interval: 'daily' | 'hourly';
  points: HistoryPoint[];
  /** [startIndex, endIndex] runs of contiguous points */
  segments: [number, number][];
  gaps: { from: string; to: string; hours: number }[];
};

/* GET /api/v2/stock/{ticker}/insight — insight is null when the ticker has
   no score this tick or the generation failed (generated_at is then absent). */
export interface StockInsight {
  ticker: string;
  insight: string | null;
  generated_at?: string | null;
}

/* GET /api/v2/stock/{ticker}/quote — all null when yfinance had no quote. */
export interface StockQuote {
  ticker: string;
  price: number | null;
  change: number | null;
  change_percent: number | null;
}

/* GET /api/v2/stock/{ticker}/news — at most 9, newest first. */
export interface StockNews {
  ticker: string;
  articles: NewsHeadline[];
}

// ─────────────────────────────────────────────────────────────────────────────
// v2 — GET /api/v2/market/screener  (services/screener.py)
// ─────────────────────────────────────────────────────────────────────────────

export type SpreadClass = 'tight' | 'moderate' | 'wide';

export type ScreenerRow = {
  ticker: string;
  name: string | null;
  sector: string | null;
  score: number;
  change_1d: number | null;
  percentile: number | null;
  confidence: number | null;
  sub: Record<Channel, number | null>;
  spread: number | null;
  spread_class: SpreadClass | null;
  rank: number | null;
  sector_size: number | null;
  missing_layers: string[];
  cold_start: boolean;
  stale: boolean;
};

export type ScreenerPayload = {
  generated_at: string;
  tick_timestamp: string | null;
  universe_scored: number;
  rows: ScreenerRow[];
};

// ─────────────────────────────────────────────────────────────────────────────
// v2 — GET /api/v2/market/sp500  (api/routes/market_v2.py, services/market_stats.py)
// ─────────────────────────────────────────────────────────────────────────────

export type IndexLevel = {
  value: number;
  change: number | null;
  change_pct: number | null;
};

export type Mover = {
  ticker: string;
  name: string | null;
  score: number | null;
  change_1d: number | null;
};

export type Constituent = {
  ticker: string;
  name: string | null;
  sector: string | null;
  score: number | null;
  rank: number | null;
  sector_size: number | null;
};

export type HistogramBucket = { from: number; to: number; count: number };

export type SectorRow = {
  sector: string | null;
  average_score: number | null;
  size: number | null;
};

export type Sp500Payload = {
  timestamp: string | null;
  universe_scored: number | null;
  level: IndexLevel | null;
  breadth: {
    above_50_pct: number | null;
    above_50_count: number | null;
    improving_pct: number | null;
  };
  stats: {
    mean: number | null;
    median: number | null;
    stdev: number | null;
    min: number | null;
    max: number | null;
    bullish_count: number | null;
    bullish_pct: number | null;
    bearish_count: number | null;
    bearish_pct: number | null;
  };
  histogram: HistogramBucket[];
  sectors: SectorRow[];
  widest_sector_gap: {
    value: number | null;
    top_sector: string | null;
    bottom_sector: string | null;
  };
  movers: { top: Mover[]; bottom: Mover[] };
  constituents: Constituent[];
  freshness: {
    cache_age_seconds: number | null;
    market_hours: { is_open: boolean } | null;
  };
};
