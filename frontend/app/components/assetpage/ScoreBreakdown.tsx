import type { SubScore, SubScoreKey } from '@/lib/types';
import FadeIn from '@/app/components/shared/FadeIn';
import styles from './AssetPage.module.css';
import { scoreColor } from './helpers';

const SIGNAL_ORDER = [
  'news_sentiment',
  'reddit_momentum',
  'analyst_consensus',
  'price_momentum',
  'rsi',
  'google_trends',
  'volume_anomaly',
] as const;

const SIGNAL_LABELS: Record<string, string> = {
  news_sentiment:    'News Sentiment',
  reddit_momentum:   'Reddit Momentum',
  analyst_consensus: 'Analyst Consensus',
  price_momentum:    'Price Momentum (1M)',
  rsi:               'RSI Position',
  google_trends:     'Google Trends',
  volume_anomaly:    'Volume Anomaly',
};

const SIGNAL_WEIGHTS: Record<string, string> = {
  news_sentiment:    '25%',
  reddit_momentum:   '20%',
  analyst_consensus: '15%',
  price_momentum:    '15%',
  rsi:               '10%',
  google_trends:     '10%',
  volume_anomaly:     '5%',
};

function barColor(s: number): string {
  if (s >= 60) return 'var(--green)';
  if (s >= 40) return 'var(--amber)';
  return 'var(--red)';
}

interface ScoreBreakdownProps {
  score: number;
  label: string | undefined;
  subScores: Partial<Record<SubScoreKey, SubScore>>;
  /** Signals that contributed to the score */
  nAvail: number;
  /** Signals the scorer knows about */
  nTotal: number;
}

/* Per-signal bars showing how the composite score was assembled. */
export default function ScoreBreakdown({ score, label, subScores, nAvail, nTotal }: ScoreBreakdownProps) {
  const scoreCol = scoreColor(score);

  return (
    <FadeIn delay={30}>
    <div className={styles.section}>
      <div className={styles.secLabel}>Score breakdown</div>
      <div className={styles.pillar}>

        {/* Header row */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px', borderBottom: '1px solid var(--line)',
        }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 28, fontWeight: 700, color: scoreCol, lineHeight: 1 }}>
              {Math.round(score)}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600, color: scoreCol }}>
              {label ?? 'Neutral'}
            </span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--tx3)', fontFamily: 'var(--mono)' }}>
            {nAvail} / {nTotal} signals available
          </span>
        </div>

        {/* Signal rows */}
        <div>
          {SIGNAL_ORDER.map((key, i) => {
            const sig       = subScores[key] ?? { score: null, weight: 0, available: false };
            const available = sig.available as boolean;
            const subScore  = sig.score as number | null;
            const effWeight = sig.weight > 0
              ? `${Math.round(sig.weight * 100)}%`
              : SIGNAL_WEIGHTS[key];

            return (
              <div
                key={key}
                className={styles.sbRow}
                style={{
                  borderBottom: i < SIGNAL_ORDER.length - 1 ? '1px solid var(--line)' : 'none',
                  opacity: available ? 1 : 0.38,
                }}
              >
                {/* Name */}
                <span style={{ fontSize: 12, color: 'var(--tx2)', fontWeight: 500 }}>
                  {SIGNAL_LABELS[key]}
                </span>

                {/* Bar */}
                <div style={{
                  height: 4, background: 'rgba(255,255,255,0.06)',
                  borderRadius: 2, overflow: 'hidden',
                }}>
                  {available && subScore != null ? (
                    <div style={{
                      height: '100%',
                      width: `${subScore}%`,
                      borderRadius: 2,
                      background: barColor(subScore),
                      transition: 'width 0.6s cubic-bezier(0.16,1,0.3,1)',
                    }} />
                  ) : null}
                </div>

                {/* Score */}
                <span style={{
                  fontSize: 12, fontFamily: 'var(--mono)',
                  color: available && subScore != null ? 'var(--tx1)' : 'var(--tx3)',
                  textAlign: 'right',
                }}>
                  {available && subScore != null ? Math.round(subScore) : '—'}
                </span>

                {/* Weight */}
                <span style={{
                  fontSize: 11, color: 'var(--tx3)',
                  textAlign: 'right', fontFamily: 'var(--mono)',
                }}>
                  {effWeight}
                </span>
              </div>
            );
          })}
        </div>

      </div>
    </div>
    </FadeIn>
  );
}
