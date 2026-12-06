import type { AnalystData, PriceData, TechnicalIndicators } from '@/lib/types';
import styles from './AssetPage.module.css';
import { calcUpside, fmtMillions, tagClass, truncateTag } from './helpers';

interface TechnicalPillarProps {
  tech: Partial<TechnicalIndicators>;
  price: Partial<PriceData>;
  analyst: Partial<AnalystData>;
}

/* Signal-breakdown pillar 1: RSI, moving-average ladder, 52-week range, volume. */
export default function TechnicalPillar({ tech, price, analyst }: TechnicalPillarProps) {
  // Derive bullish MA signal count
  const maScores = [
    tech.price_vs_5d_ma_percent,
    tech.price_vs_20d_ma_percent,
    tech.price_vs_50d_ma_percent,
    tech.price_vs_200d_ma_percent,
  ].filter((v): v is number => v != null);
  const technicalBullCount = maScores.filter(v => v > 0).length;
  const techTag = technicalBullCount >= 3 ? { label: 'Bullish', cls: styles.tBull }
    : technicalBullCount >= 1 ? { label: 'Mixed', cls: styles.tNeu }
    : { label: 'Bearish', cls: styles.tBear };

  // RSI calculations
  const rsi = tech.rsi_14 as number | null | undefined;
  const rsiZone = rsi == null ? 'No data'
    : rsi >= 70 ? 'Overbought'
    : rsi <= 30 ? 'Oversold'
    : 'Neutral zone';
  const rsiColor = rsi == null ? 'var(--tx2)'
    : rsi >= 70 ? 'var(--red)'
    : rsi <= 30 ? 'var(--green)'
    : 'var(--amber)';
  // SVG needle angle (0=oversold left, 180=overbought right)
  const rsiAngle = rsi != null ? (rsi / 100) * Math.PI : Math.PI / 2;
  const needleX = 48 + 32 * Math.cos(Math.PI - rsiAngle);
  const needleY = 52 - 32 * Math.sin(Math.PI - rsiAngle);
  // Dasharray for arc: total ~125.7, offset so filled portion = (rsi/100)*125.7
  const rsiDash = 125.7;
  const rsiOffset = rsiDash - (rsi != null ? (rsi / 100) * rsiDash : 0);

  // MA ladder: compute positions relative to all MA values
  const cur   = price.current_price as number | null | undefined;
  const ma5   = tech.five_day_ma as number | null | undefined;
  const ma20  = tech.twenty_day_ma as number | null | undefined;
  const ma50  = tech.fifty_day_ma as number | null | undefined;
  const ma200 = tech.two_hundred_day_ma as number | null | undefined;
  const low52  = price.week_52_low as number | null | undefined;
  const high52 = price.week_52_high as number | null | undefined;
  const meanPT = analyst.price_target_mean ?? analyst.mean_target;

  const allMAs = [ma5, ma20, ma50, ma200, cur, meanPT].filter((v): v is number => v != null);
  const ladderMin = allMAs.length > 0 ? Math.min(...allMAs) * 0.97 : 0;
  const ladderMax = allMAs.length > 0 ? Math.max(...allMAs) * 1.03 : 100;

  function toPos(val: number | null | undefined): number {
    if (val == null || ladderMax === ladderMin) return 50;
    return Math.min(100, Math.max(0, ((val - ladderMin) / (ladderMax - ladderMin)) * 100));
  }
  const curPct   = toPos(cur);
  const ma5Pct   = toPos(ma5);
  const ma20Pct  = toPos(ma20);
  const ma50Pct  = toPos(ma50);
  const ma200Pct = toPos(ma200);
  const ptPct    = toPos(meanPT);

  // 52W range
  const w52Pct = cur != null && low52 != null && high52 != null && high52 !== low52
    ? Math.round(((cur - low52) / (high52 - low52)) * 100)
    : null;
  const w52Tag = w52Pct == null ? 'Mid range'
    : w52Pct > 70 ? 'Near highs'
    : w52Pct > 40 ? 'Mid range'
    : 'Near lows';
  const w52TagCls = w52Tag === 'Near highs' ? styles.tBull
    : w52Tag === 'Near lows' ? styles.tBear : styles.tNeu;
  const w52Color = w52Tag === 'Near highs' ? 'var(--green)'
    : w52Tag === 'Near lows' ? 'var(--red)' : 'var(--amber)';

  // Volume
  const vol    = price.volume as number | null | undefined;
  const avgVol = price.average_volume as number | null | undefined;
  const volRatio = vol != null && avgVol != null && avgVol > 0 ? vol / avgVol : null;
  const volPct   = volRatio != null ? Math.min(100, (volRatio / 3) * 100) : 0;
  const avgPct   = 100 / 3;
  const volColor = volRatio == null ? 'var(--tx2)'
    : volRatio > 2 ? 'var(--red)'
    : volRatio > 1.3 ? 'var(--amber)'
    : 'var(--green)';
  const volTag = volRatio == null ? '—'
    : volRatio > 2 ? 'Very High'
    : volRatio > 1.3 ? 'Elevated'
    : 'Normal';
  const volTagCls = volTag === 'Very High' ? styles.tBear
    : volTag === 'Elevated' ? styles.tNeu : styles.tBull;

  return (
    <div className={styles.pillar}>
      <div className={styles.pillarHeader}>
        <span className={styles.pillarPip} style={{ background: 'var(--blue)', boxShadow: '0 0 6px var(--blue)' }} />
        <span className={styles.pillarName}>Technical</span>
        <span className={`${styles.tag} ${techTag.cls}`}>{techTag.label}</span>
      </div>
      <div className={styles.pillarBody}>

        {/* Cell 1: RSI */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>RSI (14)</div>
          <div className={styles.cellChart}>
            <div className={styles.rsiLayout}>
              <svg width="96" height="58" viewBox="0 0 96 58">
                <defs>
                  <linearGradient id="rsiG" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%"   stopColor="#f06060" />
                    <stop offset="35%"  stopColor="#e0a030" />
                    <stop offset="100%" stopColor="#1dcc9a" />
                  </linearGradient>
                </defs>
                <path d="M 8 52 A 40 40 0 0 1 88 52" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" strokeLinecap="round"/>
                <path d="M 8 52 A 40 40 0 0 1 88 52" fill="none" stroke="url(#rsiG)" strokeWidth="7" strokeLinecap="round" strokeDasharray={rsiDash} strokeDashoffset={rsiOffset}/>
                <line x1="48" y1="52" x2={needleX} y2={needleY} stroke="white" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
                <circle cx="48" cy="52" r="4" fill="var(--surface-2)" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"/>
                <text x="3" y="57" fontFamily="'Geist Mono'" fontSize="8" fill="#4a5568">OS</text>
                <text x="77" y="57" fontFamily="'Geist Mono'" fontSize="8" fill="#4a5568">OB</text>
              </svg>
              <div>
                <div className={styles.rsiNum} style={{ color: rsiColor }}>
                  {rsi != null ? rsi.toFixed(1) : '—'}
                </div>
                <div className={styles.rsiZone}>{rsiZone}</div>
                <div className={styles.rsiBandsRow}>Bands: 30 / 70</div>
                <span className={`${styles.tag} ${tagClass(tech.rsi_signal)}`}>{truncateTag(tech.rsi_signal)}</span>
              </div>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>RSI (14)</span>
              <span className={styles.nrVal} style={{ color: rsiColor }}>{rsi != null ? rsi.toFixed(1) : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${tagClass(tech.rsi_signal)}`}>{truncateTag(tech.rsi_signal)}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Oversold threshold</span>
              <span className={styles.nrVal}>30</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Overbought threshold</span>
              <span className={styles.nrVal}>70</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Distance from oversold</span>
              <span className={styles.nrVal} style={{ color: rsi != null && rsi - 30 > 0 ? 'var(--green)' : 'var(--red)' }}>
                {rsi != null ? `${rsi - 30 >= 0 ? '+' : ''}${(rsi - 30).toFixed(0)}` : '—'}
              </span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Distance from overbought</span>
              <span className={styles.nrVal}>{rsi != null ? `${(rsi - 70).toFixed(0)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>

        {/* Cell 2: Moving averages */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Moving averages — 5d · 20d · 50d · 200d</div>
          <div className={styles.cellChart}>
            <div className={styles.ladderTrack}>
              {ma200 != null && (
                <div className={styles.lm} style={{ left: `${ma200Pct}%`, background: (tech.price_vs_200d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  <div className={styles.lmTop}>200d</div>
                  <div className={styles.lmBot} style={{ color: (tech.price_vs_200d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>${ma200.toFixed(0)}</div>
                </div>
              )}
              {ma50 != null && (
                <div className={styles.lm} style={{ left: `${ma50Pct}%`, background: (tech.price_vs_50d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  <div className={styles.lmTop}>50d</div>
                  <div className={styles.lmBot} style={{ color: (tech.price_vs_50d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>${ma50.toFixed(0)}</div>
                </div>
              )}
              {ma20 != null && (
                <div className={styles.lm} style={{ left: `${ma20Pct}%`, background: (tech.price_vs_20d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  <div className={styles.lmTop}>20d</div>
                  <div className={styles.lmBot} style={{ color: (tech.price_vs_20d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>${ma20.toFixed(0)}</div>
                </div>
              )}
              {ma5 != null && (
                <div className={styles.lm} style={{ left: `${ma5Pct}%`, background: (tech.price_vs_5d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                  <div className={styles.lmTop}>5d</div>
                  <div className={styles.lmBot} style={{ color: (tech.price_vs_5d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>${ma5.toFixed(0)}</div>
                </div>
              )}
              {cur != null && (
                <>
                  <div className={styles.nowPin} style={{ left: `${curPct}%` }}/>
                  <div className={styles.nowChip} style={{ left: `${curPct}%` }}>${cur.toFixed(2)} now</div>
                </>
              )}
              {meanPT != null && (
                <div className={styles.lm} style={{ left: `${ptPct}%`, background: 'var(--blue)' }}>
                  <div className={styles.lmTop} style={{ color: 'var(--blue)' }}>Mean PT</div>
                  <div className={styles.lmBot} style={{ color: 'var(--blue)' }}>${(meanPT as number).toFixed(0)}</div>
                </div>
              )}
            </div>
            <div className={styles.ladderAxis} style={{ marginTop: 28 }}>
              <span>{allMAs.length > 0 ? `$${ladderMin.toFixed(0)}` : '—'}</span>
              <span>{cur != null ? `$${cur.toFixed(0)} now` : '—'}</span>
              <span>{allMAs.length > 0 ? `$${ladderMax.toFixed(0)}` : '—'}</span>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Current price</span>
              <span className={styles.nrVal}>{cur != null ? `$${cur.toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>5-day MA</span>
              <span className={styles.nrVal} style={{ color: (tech.price_vs_5d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {ma5 != null ? `$${ma5.toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}>
                {ma5 != null && <span className={`${styles.tag} ${(tech.price_vs_5d_ma_percent ?? 0) >= 0 ? styles.tBull : styles.tBear}`}>
                  {(tech.price_vs_5d_ma_percent ?? 0) >= 0 ? 'Above' : 'Below'}
                </span>}
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>20-day MA</span>
              <span className={styles.nrVal} style={{ color: (tech.price_vs_20d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {ma20 != null ? `$${ma20.toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}>
                {ma20 != null && <span className={`${styles.tag} ${(tech.price_vs_20d_ma_percent ?? 0) >= 0 ? styles.tBull : styles.tBear}`}>
                  {(tech.price_vs_20d_ma_percent ?? 0) >= 0 ? 'Above' : 'Below'}
                </span>}
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>50-day MA</span>
              <span className={styles.nrVal} style={{ color: (tech.price_vs_50d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {ma50 != null ? `$${ma50.toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}>
                <span className={`${styles.tag} ${(tech.price_vs_50d_ma_percent ?? 0) >= 0 ? styles.tBull : styles.tBear}`}>
                  {(tech.price_vs_50d_ma_percent ?? 0) >= 0 ? 'Above' : 'Below'}
                </span>
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>200-day MA</span>
              <span className={styles.nrVal} style={{ color: (tech.price_vs_200d_ma_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {ma200 != null ? `$${ma200.toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}>
                <span className={`${styles.tag} ${(tech.price_vs_200d_ma_percent ?? 0) >= 0 ? styles.tBull : styles.tBear}`}>
                  {(tech.price_vs_200d_ma_percent ?? 0) >= 0 ? 'Above' : 'Below'}
                </span>
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Mean price target</span>
              <span className={styles.nrVal} style={{ color: 'var(--blue)' }}>
                {meanPT != null ? `$${(meanPT as number).toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}>
                {meanPT != null && cur != null && (
                  <span className={`${styles.tag} ${(meanPT as number) >= cur ? styles.tBull : styles.tBear}`}>
                    {calcUpside(meanPT as number, cur)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Cell 3: 52W Range */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>52-week range</div>
          <div className={styles.cellChart}>
            <div className={styles.w52Prices}>
              <span className={styles.neg} style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>
                {low52 != null ? `$${low52.toFixed(2)}` : '—'}
              </span>
              <span className={styles.pos} style={{ fontFamily: 'var(--mono)', fontSize: 13 }}>
                {high52 != null ? `$${high52.toFixed(2)}` : '—'}
              </span>
            </div>
            <div className={styles.w52Track}>
              <div className={styles.w52Fill} style={{ width: `${w52Pct ?? 50}%` }}/>
              <div className={styles.w52Thumb} style={{ left: `${w52Pct ?? 50}%` }}/>
            </div>
            <div className={styles.w52Axis}><span>52W Low</span><span>52W High</span></div>
            <div className={styles.w52Big} style={{ color: w52Color }}>
              {w52Pct != null ? `${w52Pct}%` : '—'}
            </div>
            <div className={styles.w52Sub}>of 52-week range</div>
            <span className={`${styles.tag} ${w52TagCls}`}>{w52Tag}</span>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Current price</span>
              <span className={styles.nrVal}>{cur != null ? `$${cur.toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>52-week low</span>
              <span className={styles.nrVal} style={{ color: 'var(--red)' }}>{low52 != null ? `$${low52.toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>52-week high</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{high52 != null ? `$${high52.toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Range position</span>
              <span className={styles.nrVal} style={{ color: w52Color }}>{w52Pct != null ? `${w52Pct}%` : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${w52TagCls}`}>{w52Tag}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Distance from high</span>
              <span className={styles.nrVal} style={{ color: 'var(--red)' }}>
                {cur != null && high52 != null ? `${(((cur - high52) / high52) * 100).toFixed(1)}%` : '—'}
              </span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Distance from low</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>
                {cur != null && low52 != null
                  ? `${cur - low52 >= 0 ? '+' : ''}${(((cur - low52) / low52) * 100).toFixed(1)}%`
                  : '—'}
              </span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>

        {/* Cell 4: Volume */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Volume vs average</div>
          <div className={styles.cellChart}>
            <div className={styles.volBig} style={{ color: volColor }}>
              {volRatio != null ? `${volRatio.toFixed(1)}×` : '—'}
            </div>
            <div className={styles.volSub}>vs 30-day average</div>
            <div className={styles.volTrack}>
              <div className={styles.volFill} style={{ width: `${volPct}%`, background: volColor }}/>
              <div className={styles.volAvg} style={{ left: `${avgPct}%` }}/>
            </div>
            <div className={styles.volAxis}><span>0×</span><span>avg</span><span>3×</span></div>
            <span className={`${styles.tag} ${volTagCls}`}>{volTag}</span>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Today&apos;s volume</span>
              <span className={styles.nrVal}>{vol != null ? fmtMillions(vol) : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>30-day avg volume</span>
              <span className={styles.nrVal}>{avgVol != null ? fmtMillions(avgVol) : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Volume ratio</span>
              <span className={styles.nrVal} style={{ color: volColor }}>{volRatio != null ? `${volRatio.toFixed(1)}×` : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${volTagCls}`}>{volTag}</span></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
