import type { InstitutionalData } from '@/lib/types';
import FadeIn from '@/app/components/shared/FadeIn';
import styles from './AssetPage.module.css';
import { fmtShares } from './helpers';

interface InstitutionalSectionProps {
  inst: Partial<InstitutionalData>;
}

/* Ownership / short-interest stats and the top-holders table. Rendered only
   for assets with institutional data. */
export default function InstitutionalSection({ inst }: InstitutionalSectionProps) {
  return (
    <FadeIn delay={60}>
    <div className={styles.section}>
      <div className={styles.secLabel}>Institutional &amp; insider activity</div>

      <div className={styles.instTop}>
        <div className={styles.instStat}>
          <div className={styles.instLabel}>Institutional ownership</div>
          <div className={styles.instVal}>
            {inst.percent_held_by_institutions != null
              ? `${inst.percent_held_by_institutions.toFixed(1)}%`
              : '—'}
          </div>
          <div className={styles.instSub}>of float</div>
        </div>
        <div className={styles.instStat}>
          <div className={styles.instLabel}>Insider ownership</div>
          <div className={styles.instVal}>
            {inst.percent_held_by_insiders != null
              ? `${inst.percent_held_by_insiders.toFixed(2)}%`
              : '—'}
          </div>
          <div className={styles.instSub}>of float</div>
        </div>
        <div className={styles.instStat}>
          <div className={styles.instLabel}>Short float</div>
          <div className={styles.instVal}>
            {inst.short_percent_of_float != null
              ? `${inst.short_percent_of_float.toFixed(1)}%`
              : '—'}
          </div>
          <div className={styles.instSub}>of float</div>
        </div>
        <div className={styles.instStat}>
          <div className={styles.instLabel}>Short ratio</div>
          <div className={styles.instVal}>
            {inst.short_ratio != null ? inst.short_ratio.toFixed(1) : '—'}
          </div>
          <div className={styles.instSub}>days to cover</div>
        </div>
      </div>

      {(inst.top_holders ?? []).length > 0 && (
        <div className={styles.holdersTable}>
          <div className={styles.htHead}>
            <span>Holder</span>
            <span>Shares</span>
            <span>% owned</span>
            <span>Change</span>
          </div>
          {(inst.top_holders ?? []).map((h, i) => (
            <div key={i} className={styles.htRow}>
              <span className={styles.htTx1}>{h.holder ?? '—'}</span>
              <span>{fmtShares(h.shares)}</span>
              <span>{h.percent_held != null ? `${h.percent_held.toFixed(2)}%` : '—'}</span>
              <span className={(h.change_percent ?? 0) > 0 ? styles.htPos : (h.change_percent ?? 0) < 0 ? styles.htNeg : ''}>
                {h.change_percent != null
                  ? `${h.change_percent >= 0 ? '+' : ''}${h.change_percent.toFixed(1)}%`
                  : '—'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
    </FadeIn>
  );
}
