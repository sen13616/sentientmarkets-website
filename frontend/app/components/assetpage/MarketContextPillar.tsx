import type { FearGreed, InstitutionalData } from '@/lib/types';
import styles from './AssetPage.module.css';
import { fmtMillions, tagClass } from './helpers';

interface MarketContextPillarProps {
  fg: Partial<FearGreed>;
  inst: Partial<InstitutionalData>;
  hasFearGreed: boolean;
}

/* Signal-breakdown pillar 3: CNN Fear & Greed, its sub-indicators, volatility
   mood and short interest. */
export default function MarketContextPillar({ fg, inst, hasFearGreed }: MarketContextPillarProps) {
  const fgScore = fg.score as number | null | undefined;
  const fgLabel = fg.label as string | null | undefined;
  const fgTrend = fg.trend as string | null | undefined;
  const fgPrevWeek  = fg.one_week_ago as number | null | undefined;
  const fgPrevMonth = fg.one_month_ago as number | null | undefined;

  const fgPct = fgScore != null ? Math.min(100, Math.max(0, fgScore)) : 50;
  const fgColor = fgScore == null ? 'var(--amber)'
    : fgScore >= 65 ? 'var(--green)'
    : fgScore >= 40 ? 'var(--amber)'
    : 'var(--red)';

  // Sub-indicators
  const subs: Partial<FearGreed['sub_indicators']> = fg.sub_indicators ?? {};
  const momentum    = subs.market_momentum?.score as number | null | undefined;
  const strength    = subs.stock_price_strength?.score as number | null | undefined;
  const breadth     = subs.stock_price_breadth?.score as number | null | undefined;
  const putCall     = subs.put_call_ratio?.score as number | null | undefined;
  const volatility  = subs.market_volatility?.score as number | null | undefined;
  const junkBond    = subs.junk_bond_demand?.score as number | null | undefined;

  const subList = [
    { lbl: 'Momentum',   val: momentum },
    { lbl: 'Stock str.', val: strength },
    { lbl: 'Breadth',    val: breadth },
    { lbl: 'Put/Call',   val: putCall },
    { lbl: 'Volatility', val: volatility },
    { lbl: 'Junk bond',  val: junkBond },
  ];
  function subColor(v: number | null | undefined): string {
    if (v == null) return 'var(--tx2)';
    if (v >= 55) return 'var(--green)';
    if (v >= 35) return 'var(--amber)';
    return 'var(--red)';
  }
  function subTagCls(v: number | null | undefined): string {
    if (v == null) return styles.tNeu;
    if (v >= 55) return styles.tBull;
    if (v >= 35) return styles.tNeu;
    return styles.tBear;
  }
  function subTagLabel(v: number | null | undefined): string {
    if (v == null) return 'N/A';
    if (v >= 65) return 'Bullish';
    if (v >= 55) return 'Bullish';
    if (v >= 35) return 'Neutral';
    return 'Fear';
  }

  const subScores = subList.map(s => s.val).filter((v): v is number => v != null);
  const subAvg = subScores.length > 0 ? subScores.reduce((a, b) => a + b, 0) / subScores.length : null;

  // Volatility mood — fg.sub_indicators.market_volatility.score is a
  // 0-100 CNN Fear & Greed component, NOT the actual VIX. Higher =
  // calmer conditions scored as greed; lower = volatile / fear.
  const volMoodScore = volatility;
  const volMoodLabel = volMoodScore == null ? 'Unknown'
    : volMoodScore >= 55 ? 'Calm conditions'
    : volMoodScore >= 35 ? 'Neutral'
    : 'Volatile conditions';
  const volMoodPct = volMoodScore != null ? Math.min(100, Math.max(0, volMoodScore)) : 0;
  const volMoodTagCls = volMoodScore == null ? styles.tNeu
    : volMoodScore >= 55 ? styles.tBull
    : volMoodScore >= 35 ? styles.tNeu
    : styles.tBear;

  // Short float (from institutional data)
  const shortFloat = inst.short_percent_of_float as number | null | undefined;
  const shortRatio = inst.short_ratio as number | null | undefined;
  const sharesShort = inst.shares_short as number | null | undefined;
  const shortPct = shortFloat != null ? Math.min(100, (shortFloat / 15) * 100) : 0;
  const shortColor = shortFloat == null ? 'var(--green)'
    : shortFloat < 5 ? 'var(--green)'
    : shortFloat < 10 ? 'var(--amber)'
    : 'var(--red)';
  const shortTagCls = shortFloat == null ? styles.tBull
    : shortFloat < 5 ? styles.tBull
    : shortFloat < 10 ? styles.tNeu
    : styles.tBear;
  const shortTagLabel = shortFloat == null ? 'N/A'
    : shortFloat < 5 ? 'Low pressure'
    : shortFloat < 10 ? 'Elevated'
    : 'High pressure';

  const mktCtxTagCls = fgScore == null ? styles.tNeu
    : fgScore >= 55 ? styles.tBull
    : fgScore >= 35 ? styles.tNeu
    : styles.tBear;
  const mktCtxLabel = fgScore == null ? 'Neutral'
    : fgScore >= 55 ? 'Bullish' : fgScore >= 35 ? 'Neutral' : 'Bearish';

  function fgTagCls(v: number | null | undefined): string {
    if (v == null) return styles.tNeu;
    if (v >= 55) return styles.tBull;
    if (v >= 35) return styles.tNeu;
    return styles.tBear;
  }
  function fgTagLabel(v: number | null | undefined): string {
    if (v == null) return 'N/A';
    if (v >= 75) return 'Extreme Greed';
    if (v >= 55) return 'Greed';
    if (v >= 45) return 'Neutral';
    if (v >= 25) return 'Fear';
    return 'Extreme Fear';
  }

  return (
    <div className={styles.pillar}>
      <div className={styles.pillarHeader}>
        <span className={styles.pillarPip} style={{ background: 'var(--amber)', boxShadow: '0 0 6px var(--amber)' }} />
        <span className={styles.pillarName}>Market Context</span>
        <span className={`${styles.tag} ${mktCtxTagCls}`}>{mktCtxLabel}</span>
      </div>
      <div className={styles.pillarBody}>

        {/* Cell 1: F&G */}
        {hasFearGreed && <div className={styles.pCell}>
          <div className={styles.pCellLabel}>CNN Fear &amp; Greed</div>
          <div className={styles.cellChart}>
            <div className={styles.fgNum} style={{ color: fgColor }}>
              {fgScore != null ? Math.round(fgScore) : '—'}
            </div>
            <div className={styles.fgLbl} style={{ color: fgColor }}>{fgLabel ?? '—'}</div>
            <div className={styles.fgTrackPillar}>
              <div className={styles.fgThumbPillar} style={{ left: `${fgPct}%`, boxShadow: `0 0 0 2px ${fgColor}` }}/>
            </div>
            <div className={styles.fgAxis}><span>Extreme Fear</span><span>Neutral</span><span>Extreme Greed</span></div>
            <div className={styles.fgPrev}>
              <span style={{ color: fgTrend === 'Rising' ? 'var(--green)' : fgTrend === 'Falling' ? 'var(--red)' : 'var(--tx2)' }}>
                {fgTrend === 'Rising' ? '↑ Rising' : fgTrend === 'Falling' ? '↓ Falling' : '→ Stable'}
              </span>
              <span style={{ marginLeft: 'auto', color: 'var(--tx3)' }}>
                Prev week:&nbsp;<span style={{ color: 'var(--tx2)' }}>{fgPrevWeek != null ? Math.round(fgPrevWeek) : '—'}</span>
              </span>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>F&amp;G score</span>
              <span className={styles.nrVal} style={{ color: fgColor }}>{fgScore != null ? Math.round(fgScore) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${fgTagCls(fgScore)}`}>{fgLabel ?? 'N/A'}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Previous close</span>
              <span className={styles.nrVal}>{fg.previous_close != null ? Math.round(fg.previous_close as number) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${fgTagCls(fg.previous_close as number)}`}>{fgTagLabel(fg.previous_close as number)}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Previous week</span>
              <span className={styles.nrVal}>{fgPrevWeek != null ? Math.round(fgPrevWeek) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${fgTagCls(fgPrevWeek)}`}>{fgTagLabel(fgPrevWeek)}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Previous month</span>
              <span className={styles.nrVal}>{fgPrevMonth != null ? Math.round(fgPrevMonth) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${fgTagCls(fgPrevMonth)}`}>{fgTagLabel(fgPrevMonth)}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Trend</span>
              <span className={styles.nrVal} style={{ color: fgTrend === 'Rising' ? 'var(--green)' : fgTrend === 'Falling' ? 'var(--red)' : 'var(--tx2)' }}>
                {fgTrend === 'Rising' ? '↑ Rising' : fgTrend === 'Falling' ? '↓ Falling' : '→ Stable'}
              </span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${tagClass(fgTrend)}`}>{fgTrend ?? 'N/A'}</span></div>
            </div>
          </div>
        </div>}

        {/* Cell 2: F&G Sub-indicators */}
        {hasFearGreed && <div className={styles.pCell}>
          <div className={styles.pCellLabel}>F&amp;G sub-indicators</div>
          <div className={styles.cellChart}>
            <div className={styles.subGrid}>
              {subList.map(({ lbl, val }) => (
                <div key={lbl}>
                  <div className={styles.subLbl}>{lbl}</div>
                  <div className={styles.subTrack}>
                    <div className={styles.subFill} style={{ width: `${val ?? 0}%`, background: subColor(val) }}/>
                  </div>
                  <div className={styles.subVal} style={{ color: subColor(val) }}>{val != null ? Math.round(val) : '—'}</div>
                </div>
              ))}
              <div className={styles.subAvg}>
                <span className={styles.subAvgLbl}>Average score</span>
                <span className={styles.subAvgVal}>{subAvg != null ? subAvg.toFixed(1) : '—'}</span>
              </div>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            {[
              { name: 'Market momentum',    val: momentum,   lbl: subs.market_momentum?.label },
              { name: 'Stock price strength', val: strength, lbl: subs.stock_price_strength?.label },
              { name: 'Stock price breadth',  val: breadth,  lbl: subs.stock_price_breadth?.label },
              { name: 'Put / call ratio',   val: putCall,    lbl: subs.put_call_ratio?.label },
              { name: 'Market volatility',  val: volatility, lbl: subs.market_volatility?.label },
              { name: 'Junk bond demand',   val: junkBond,   lbl: subs.junk_bond_demand?.label },
            ].map(({ name, val, lbl }) => (
              <div key={name} className={styles.numRow}>
                <span className={styles.nrName}>{name}</span>
                <span className={styles.nrVal} style={{ color: subColor(val) }}>{val != null ? Math.round(val) : '—'}</span>
                <div className={styles.nrTag}><span className={`${styles.tag} ${subTagCls(val)}`}>{lbl ?? subTagLabel(val)}</span></div>
              </div>
            ))}
          </div>
        </div>}

        {/* Cell 3: Volatility mood (F&G component — not the VIX) */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Volatility mood</div>
          <div className={styles.cellChart}>
            <div className={styles.vixNum} style={{ color: subColor(volMoodScore) }}>
              {volMoodScore != null ? Math.round(volMoodScore) : '—'}
            </div>
            <div className={styles.vixSub}>{volMoodLabel}</div>
            <div className={styles.vixTrack}>
              <div className={styles.vixThumb} style={{ left: `${volMoodPct}%`, boxShadow: `0 0 0 2px ${subColor(volMoodScore)}` }}/>
            </div>
            <div className={styles.vixAxis}><span>0</span><span>50</span><span>100</span></div>
            <span className={`${styles.tag} ${volMoodTagCls}`}>
              {volMoodScore == null ? 'N/A' : volMoodScore >= 55 ? 'Calm' : volMoodScore >= 35 ? 'Neutral' : 'Volatile'}
            </span>
            <div style={{ marginTop: 8, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--tx3)', lineHeight: 1.5 }}>
              CNN Fear &amp; Greed volatility component — 0-100, higher = calmer conditions scored as greed
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Volatility mood score</span>
              <span className={styles.nrVal} style={{ color: subColor(volMoodScore) }}>{volMoodScore != null ? Math.round(volMoodScore) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${volMoodTagCls}`}>{subs.market_volatility?.label ?? 'N/A'}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Calm (greed) threshold</span>
              <span className={styles.nrVal}>&ge; 55</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Fear threshold</span>
              <span className={styles.nrVal}>&lt; 35</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>

        {/* Cell 4: Short float */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Short float</div>
          <div className={styles.cellChart}>
            <div className={styles.sfNum} style={{ color: shortColor }}>
              {shortFloat != null ? `${shortFloat.toFixed(1)}%` : '—'}
            </div>
            <div className={styles.sfSub}>of float is shorted</div>
            <div className={styles.sfTrack}>
              <div className={styles.sfFill} style={{ width: `${shortPct}%`, background: shortColor }}/>
            </div>
            <div className={styles.sfAxis}><span>0%</span><span>High pressure 15%+</span></div>
            <span className={`${styles.tag} ${shortTagCls}`}>{shortTagLabel}</span>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Short float</span>
              <span className={styles.nrVal} style={{ color: shortColor }}>{shortFloat != null ? `${shortFloat.toFixed(2)}%` : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${shortTagCls}`}>{shortFloat == null ? 'N/A' : shortFloat < 5 ? 'Low' : shortFloat < 10 ? 'Elevated' : 'High'}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Short ratio</span>
              <span className={styles.nrVal}>{shortRatio != null ? (shortRatio as number).toFixed(2) : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Shares shorted</span>
              <span className={styles.nrVal}>{sharesShort != null ? fmtMillions(sharesShort) : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>High pressure level</span>
              <span className={styles.nrVal} style={{ color: 'var(--red)' }}>15%+</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
