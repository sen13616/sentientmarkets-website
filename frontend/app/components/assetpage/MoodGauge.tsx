import CountUp from '@/app/components/shared/CountUp';
import styles from './AssetPage.module.css';
import { scoreColor } from './helpers';

interface MoodGaugeProps {
  /** 0-100 composite mood score */
  score: number;
  label: string | undefined;
  confidence: string | undefined;
}

/* Gauge pane: big score, label, confidence and the bearish→bullish spectrum. */
export default function MoodGauge({ score, label, confidence }: MoodGaugeProps) {
  const scoreCol = scoreColor(score);

  return (
    <div className={styles.gaugePane}>
      <div className={styles.gaugePaneLabel}>Mood score</div>
      <div className={styles.gaugeScoreBlock}>
        <div className={styles.gaugeScore}>
          <CountUp value={score} prefix="" decimals={0} />
        </div>
        <div className={styles.gaugeWord} style={{ color: scoreCol }}>
          {label ?? 'Neutral'}
        </div>
        <div className={styles.gaugeConf}>
          {confidence ?? 'medium'} confidence
        </div>
      </div>
      <div className={styles.gaugeSpectrum}>
        <div className={styles.specTrack}>
          <div
            className={styles.specThumb}
            style={{
              left: `${score}%`,
              boxShadow: `0 0 0 2px var(--bg), 0 0 0 3px ${scoreCol}`,
            }}
          />
        </div>
        <div className={styles.specLabels}>
          <span>Bearish</span><span>Neutral</span><span>Bullish</span>
        </div>
      </div>
    </div>
  );
}
