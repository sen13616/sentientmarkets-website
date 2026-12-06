import type { Fundamentals } from '@/lib/types';
import FadeIn from '@/app/components/shared/FadeIn';
import styles from './AssetPage.module.css';
import { fmt, fmtLargeNum, fmtPct } from './helpers';

interface FundamentalsSectionProps {
  fund: Partial<Fundamentals>;
}

/* Twelve-cell fundamentals grid. Rendered only for assets with fundamentals. */
export default function FundamentalsSection({ fund }: FundamentalsSectionProps) {
  return (
    <FadeIn delay={60}>
    <div className={styles.section}>
      <div className={styles.secLabel}>Fundamentals</div>
      <div className={styles.fundGrid}>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Market cap</div>
          <div className={styles.fundVal}>{fmtLargeNum(fund.market_cap)}</div>
          <div className={styles.fundSub}>USD</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>P/E trailing</div>
          <div className={styles.fundVal}>{fund.pe_ratio_trailing != null ? `${fmt(fund.pe_ratio_trailing, 1)}×` : '—'}</div>
          <div className={styles.fundSub}>TTM</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>P/E forward</div>
          <div className={styles.fundVal}>{fund.pe_ratio_forward != null ? `${fmt(fund.pe_ratio_forward, 1)}×` : '—'}</div>
          <div className={styles.fundSub}>FY est.</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>EPS (TTM)</div>
          <div className={styles.fundVal}>{fund.eps_trailing != null ? `$${fmt(fund.eps_trailing, 2)}` : '—'}</div>
          <div className={styles.fundSub}>USD</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Revenue</div>
          <div className={styles.fundVal}>{fmtLargeNum(fund.revenue_ttm)}</div>
          <div className={styles.fundSub}>TTM</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Revenue growth</div>
          <div className={`${styles.fundVal} ${(fund.revenue_growth ?? 0) >= 0 ? styles.pos : styles.neg}`}>
            {fund.revenue_growth != null ? fmtPct(fund.revenue_growth * 100) : '—'}
          </div>
          <div className={styles.fundSub}>YoY</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Profit margin</div>
          <div className={styles.fundVal}>
            {fund.profit_margin != null ? `${fmt(fund.profit_margin * 100, 1)}%` : '—'}
          </div>
          <div className={styles.fundSub}>Net</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Free cash flow</div>
          <div className={styles.fundVal}>{fmtLargeNum(fund.free_cash_flow)}</div>
          <div className={styles.fundSub}>TTM</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>ROE</div>
          <div className={`${styles.fundVal} ${(fund.return_on_equity ?? 0) >= 0 ? styles.pos : styles.neg}`}>
            {fund.return_on_equity != null ? `${fmt(fund.return_on_equity * 100, 0)}%` : '—'}
          </div>
          <div className={styles.fundSub}>TTM</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Debt / equity</div>
          <div className={styles.fundVal}>
            {fund.debt_to_equity != null ? fmt(fund.debt_to_equity / 100, 2) : '—'}
          </div>
          <div className={styles.fundSub}>Ratio</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Beta</div>
          <div className={styles.fundVal}>{fmt(fund.beta, 2)}</div>
          <div className={styles.fundSub}>5Y monthly</div>
        </div>
        <div className={styles.fundCell}>
          <div className={styles.fundLabel}>Dividend yield</div>
          <div className={styles.fundVal}>
            {fund.dividend_yield != null ? `${fmt(fund.dividend_yield * 100, 2)}%` : '—'}
          </div>
          <div className={styles.fundSub}>Trailing</div>
        </div>
      </div>
    </div>
    </FadeIn>
  );
}
