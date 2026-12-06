import { ApiError, getSentiment } from '@/lib/api';
import type {
  AiInsights,
  AnalystData,
  AssetMeta,
  AssetType,
  FearGreed,
  Fundamentals,
  InsiderSentiment,
  InstitutionalData,
  NewsSentiment,
  PriceData,
  PriceHistory,
  RedditSentiment,
  SentimentResponse,
  SocialSentiment,
  TechnicalIndicators,
} from '@/lib/types';
import styles from '@/app/components/assetpage/AssetPage.module.css';
import Link from 'next/link';
import Footer from '@/app/components/shared/Footer';
import NavSearch from '@/app/components/shared/NavSearch';
import FadeIn from '@/app/components/shared/FadeIn';
import InsightTabs from './InsightTabs';
import PriceChart from './PriceChart';
import InvalidTickerPage from './InvalidTickerPage';
import AssetHeader from './AssetHeader';
import MoodGauge from './MoodGauge';
import ScoreBreakdown from './ScoreBreakdown';
import TechnicalPillar from './TechnicalPillar';
import SentimentPillar from './SentimentPillar';
import MarketContextPillar from './MarketContextPillar';
import NewsSection from './NewsSection';
import FundamentalsSection from './FundamentalsSection';
import AnalystSection from './AnalystSection';
import InstitutionalSection from './InstitutionalSection';

/* The backend sends either the full history or `{}` (yfinance failure), so
   three non-empty series imply the whole object is there. */
function hasChartData(h: Partial<PriceHistory>): h is PriceHistory {
  return (h.dates?.length ?? 0) > 0
    && (h.stock_prices?.length ?? 0) > 0
    && (h.index_prices?.length ?? 0) > 0;
}

interface AssetPageProps {
  ticker: string
}

/* Dark v1 asset page (crypto / ETF / commodity / forex routes, plus the
   fallback for stocks outside the v2 universe). Server component: fetches the
   v1 sentiment payload, defaults every section the backend may omit, and lays
   out the section components in this folder. */
export default async function AssetPage({ ticker: tickerParam }: AssetPageProps) {
  let data: SentimentResponse;
  try {
    data = await getSentiment(tickerParam);
  } catch (err: unknown) {
    if (err instanceof ApiError && err.status === 404 && err.code === 'invalid_ticker') {
      return <InvalidTickerPage ticker={tickerParam.toUpperCase()} />;
    }
    throw err;
  }

  const ticker     = (tickerParam || '').toUpperCase();
  const price:   Partial<PriceData>           = data.price_data       ?? {};
  const fund:    Partial<Fundamentals>        = data.fundamentals     ?? {};
  const analyst: Partial<AnalystData>         = data.analyst_data     ?? {};
  const tech:    Partial<TechnicalIndicators> = data.technical_indicators ?? {};
  const inst:    Partial<InstitutionalData>   = data.institutional_data  ?? {};
  const fg:      Partial<FearGreed>           = data.fear_and_greed   ?? {};
  const aiIns:   Partial<AiInsights>          = data.ai_insights      ?? {};
  const news:    Partial<NewsSentiment>       = data.news_sentiment   ?? {};
  const social:  Partial<SocialSentiment>     = data.social_sentiment ?? {};
  const reddit:  Partial<RedditSentiment>     = social.reddit         ?? {};
  const insider: Partial<InsiderSentiment>    = social.insider_sentiment ?? {};

  const score    = data.market_mood_score ?? 50;

  // Asset type flags
  const assetType: AssetType          = data.asset_type ?? 'stock';
  const assetMeta: Partial<AssetMeta> = data.asset_meta ?? {};
  const isStock           = assetType === 'stock';
  const isETF             = assetType === 'etf';
  const isCrypto          = assetType === 'crypto';
  const isIndex           = assetType === 'index';
  const hasFundamentals   = assetMeta.has_fundamentals   ?? isStock;
  const hasAnalyst        = assetMeta.has_analyst        ?? (isStock || isETF);
  const hasInstitutional  = assetMeta.has_institutional  ?? (isStock || isETF);
  const hasInsider        = assetMeta.has_insider        ?? isStock;
  const hasIndexComparison = assetMeta.has_index_comparison ?? (isStock || isETF);
  const hasFearGreed      = assetMeta.has_fear_greed     ?? (isStock || isETF || isIndex);
  const hasReddit         = assetMeta.has_reddit         ?? (isStock || isETF || isCrypto);

  const articles = (news.articles ?? []).slice(0, 8);
  const priceHistory: Partial<PriceHistory> = data.price_history ?? {};

  return (
    <div className={styles.page}>

      {/* ── 1. NAV ─────────────────────────────────────────────── */}
      <nav className={styles.navOuter}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.logo}>

            SentientMarkets.
          </Link>
          <NavSearch />
          <span className={styles.betaTag}>Beta Version</span>
        </div>
      </nav>

      {/* ── 2. TOP SECTION — stock header + chart + gauge ─────────── */}
      <div className={styles.topSection}>

        <AssetHeader
          ticker={ticker}
          assetType={assetType}
          assetMeta={assetMeta}
          companyName={data.company_name}
          exchange={data.exchange}
          sector={fund.sector}
          price={price}
        />

        {/* Chart + Gauge grid — HTML order: gauge left, chart right */}
        <div className={styles.chartGaugeGrid}>

          <MoodGauge
            score={score}
            label={data.market_mood_label}
            confidence={data.market_mood_confidence}
          />

          {/* Chart pane (right on desktop, below on mobile) */}
          <div className={styles.chartPane}>
            {hasChartData(priceHistory) ? (
              <PriceChart
                ticker={ticker}
                indexName={priceHistory.index_name}
                dates={priceHistory.dates}
                stockPrices={priceHistory.stock_prices}
                indexPrices={priceHistory.index_prices}
                showIndexComparison={hasIndexComparison}
              />
            ) : (
              <div className={styles.chartEmpty}>Chart data unavailable</div>
            )}
          </div>

        </div>
      </div>

      {/* ── 3. SCORE BREAKDOWN ──────────────────────────────────── */}
      <ScoreBreakdown
        score={score}
        label={data.market_mood_label}
        subScores={data.sub_scores ?? {}}
        nAvail={data.signals_available ?? 0}
        nTotal={data.signals_total ?? 7}
      />

      {/* ── 4. AI INSIGHTS ─────────────────────────────────────── */}
      <FadeIn>
      <div className={styles.aiCard}>
        <div className={styles.aiHeader}>
          <div className={styles.aiHeaderLeft}>
            <div className={styles.aiPip} />
            <span className={styles.aiHeaderLabel}>AI Insights</span>
          </div>
          <span className={`${styles.tag} ${styles.tBlue} pro-blur`} aria-hidden="true">Pro</span>
        </div>
        <InsightTabs
          summary={aiIns.summary ?? null}
          bullCase={aiIns.bull_case ?? null}
          bearCase={aiIns.bear_case ?? null}
          whatToWatch={aiIns.what_to_watch ?? null}
          ticker={ticker}
        />
      </div>
      </FadeIn>

      {/* ── 5. SIGNAL BREAKDOWN ─────────────────────────────────── */}
      <FadeIn delay={60}>
      <div className={`${styles.section} ${styles.signalGridSection}`}>
        <div className={styles.secLabel}>Signal breakdown</div>
        <div className={styles.pillarsWrap}>

          <TechnicalPillar tech={tech} price={price} analyst={analyst} />
          <SentimentPillar
            news={news}
            analyst={analyst}
            price={price}
            reddit={reddit}
            insider={insider}
            hasAnalyst={hasAnalyst}
            hasInsider={hasInsider}
            hasReddit={hasReddit}
          />
          <MarketContextPillar fg={fg} inst={inst} hasFearGreed={hasFearGreed} />

        </div>
      </div>
      </FadeIn>

      {/* ── 6. NEWS ────────────────────────────────────────────── */}
      <NewsSection articles={articles} />

      {/* ── 7. FUNDAMENTALS ────────────────────────────────────── */}
      {hasFundamentals && <FundamentalsSection fund={fund} />}

      {/* ── 8. ANALYST VIEW ────────────────────────────────────── */}
      {hasAnalyst && <AnalystSection analyst={analyst} price={price} />}

      {/* ── 9. INSTITUTIONAL ───────────────────────────────────── */}
      {hasInstitutional && <InstitutionalSection inst={inst} />}

      {/* ── 10. FOOTER ─────────────────────────────────────────── */}
      <Footer />

    </div>
  );
}
