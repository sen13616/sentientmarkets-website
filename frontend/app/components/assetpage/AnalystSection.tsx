import type { AnalystData, PriceData } from '@/lib/types';
import FadeIn from '@/app/components/shared/FadeIn';
import styles from './AssetPage.module.css';
import { calcUpside, calcUpsideClass, fmtQuarter } from './helpers';

interface AnalystSectionProps {
  analyst: Partial<AnalystData>;
  price: Partial<PriceData>;
}

/* Consensus, price targets vs the current price, and the earnings-surprise
   table. Rendered only for assets with analyst coverage. */
export default function AnalystSection({ analyst, price }: AnalystSectionProps) {
  return (
    <FadeIn delay={60}>
    <div className={styles.section}>
      <div className={styles.secLabel}>Analyst view</div>
      <div className={styles.analystGrid}>

        <div className={styles.analystConsensus}>
          <div className={styles.consensusLabel}>Consensus</div>
          <div className={styles.consensusWord}>{analyst.consensus ?? '—'}</div>
          <div className={styles.consensusScore}>
            Mean score {analyst.mean_score != null ? `${analyst.mean_score.toFixed(1)} / 5` : '—'}
          </div>
          <div className={styles.consensusCount}>
            {analyst.number_of_analysts != null ? `${analyst.number_of_analysts} analysts` : '—'}
          </div>
        </div>

        <div className={styles.analystRight}>
          <div className={styles.priceTargets}>
            <div className={styles.ptLabel}>
              Price targets{analyst.number_of_analysts != null ? ` (${analyst.number_of_analysts} analysts)` : ''}
            </div>
            <div className={styles.ptRow}>
              {[
                { label: 'Mean',   val: analyst.price_target_mean },
                { label: 'High',   val: analyst.price_target_high },
                { label: 'Median', val: analyst.price_target_median },
                { label: 'Low',    val: analyst.price_target_low },
              ].map(({ label, val }) => (
                <div key={label} className={styles.ptItem}>
                  <div className={styles.ptItemLabel}>{label}</div>
                  <div className={styles.ptItemVal}>{val != null ? `$${Math.round(val)}` : '—'}</div>
                  <div className={`${styles.ptItemSub} ${calcUpsideClass(val, price.current_price)}`}>
                    {calcUpside(val, price.current_price)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {(analyst.earnings_surprises ?? []).length > 0 && (
            <div className={styles.earningsTable}>
              <div className={styles.etHead}>
                <span>Quarter</span>
                <span>EPS est.</span>
                <span>EPS actual</span>
                <span>Surprise</span>
              </div>
              {(analyst.earnings_surprises ?? []).map((row, i) => (
                <div key={i} className={styles.etRow}>
                  <span className={styles.etTx1}>{fmtQuarter(row.period)}</span>
                  <span>{row.estimate != null ? `$${row.estimate.toFixed(2)}` : '—'}</span>
                  <span className={styles.etTx1}>{row.actual != null ? `$${row.actual.toFixed(2)}` : '—'}</span>
                  <span className={(row.surprise_percent ?? 0) >= 0 ? styles.etPos : styles.etNeg}>
                    {row.surprise_percent != null
                      ? `${row.surprise_percent >= 0 ? '+' : ''}${row.surprise_percent.toFixed(1)}%`
                      : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
    </FadeIn>
  );
}
