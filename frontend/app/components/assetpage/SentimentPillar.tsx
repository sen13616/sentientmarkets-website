import type {
  AnalystData,
  InsiderSentiment,
  NewsSentiment,
  PriceData,
  RedditSentiment,
} from '@/lib/types';
import styles from './AssetPage.module.css';
import { tagClass } from './helpers';

interface SentimentPillarProps {
  news: Partial<NewsSentiment>;
  analyst: Partial<AnalystData>;
  price: Partial<PriceData>;
  reddit: Partial<RedditSentiment>;
  insider: Partial<InsiderSentiment>;
  hasAnalyst: boolean;
  hasInsider: boolean;
  hasReddit: boolean;
}

/* Signal-breakdown pillar 2: analyst consensus, price targets, news sentiment,
   Reddit + insider activity. */
export default function SentimentPillar({
  news,
  analyst,
  price,
  reddit,
  insider,
  hasAnalyst,
  hasInsider,
  hasReddit,
}: SentimentPillarProps) {
  const totalArticles = (news.bullish_count ?? 0) + (news.neutral_count ?? 0) + (news.bearish_count ?? 0);
  const bullPct  = totalArticles > 0 ? Math.round((news.bullish_count ?? 0) / totalArticles * 100) : 0;
  const neutPct  = totalArticles > 0 ? Math.round((news.neutral_count ?? 0) / totalArticles * 100) : 0;
  const bearPct  = totalArticles > 0 ? 100 - bullPct - neutPct : 0;

  const sentScore = news.average_sentiment_score as number | null | undefined;
  const sentCircum = 2 * Math.PI * 28; // r=28
  const sentOffset = sentCircum - (sentScore != null ? Math.min(1, Math.max(0, (sentScore + 1) / 2)) * sentCircum : sentCircum / 2);
  const sentColor  = sentScore == null ? 'var(--tx2)'
    : sentScore >= 0.3 ? 'var(--green)'
    : sentScore >= -0.1 ? 'var(--amber)'
    : 'var(--red)';

  // Analyst — per-grade counts render only when the API provides
  // them; we never fabricate a split from mean_score.
  const totalAnalysts = analyst.number_of_analysts ?? 0;
  const hasGradeCounts = (analyst.strong_buy as number | null) != null;
  const strongBuy = hasGradeCounts ? (analyst.strong_buy as number) : null;
  const buyCount  = hasGradeCounts ? ((analyst.buy ?? 0) as number) : null;
  const holdCount = hasGradeCounts ? ((analyst.hold ?? 0) as number) : null;
  const sellCount = hasGradeCounts
    ? ((analyst.sell ?? 0) as number) + ((analyst.strong_sell ?? 0) as number)
    : null;

  const buyTotal   = hasGradeCounts ? (strongBuy! + buyCount!) : null;
  const holdTotal  = holdCount;
  const sellTotal  = sellCount;
  const buyPctBar  = hasGradeCounts && totalAnalysts > 0 ? Math.round((buyTotal!  / totalAnalysts) * 100) : 0;
  const holdPctBar = hasGradeCounts && totalAnalysts > 0 ? Math.round((holdTotal! / totalAnalysts) * 100) : 0;
  const sellPctBar = hasGradeCounts && totalAnalysts > 0 ? 100 - buyPctBar - holdPctBar : 0;

  const consensus = analyst.consensus as string | null | undefined;
  const verdictColor = (consensus?.toLowerCase().includes('buy'))  ? 'var(--green)'
    : (consensus?.toLowerCase().includes('sell')) ? 'var(--red)' : 'var(--amber)';

  // Price target
  const cur2      = price.current_price as number | null | undefined;
  const ptLow     = analyst.price_target_low  ?? analyst.low_target;
  const ptMean    = analyst.price_target_mean ?? analyst.mean_target;
  const ptMedian  = analyst.price_target_median ?? analyst.median_target;
  const ptHigh    = analyst.price_target_high ?? analyst.high_target;
  const upside    = analyst.upside_to_target_percent as number | null | undefined;

  // Compute positions on [ptLow, ptHigh] axis
  function ptPos(val: number | null | undefined): number {
    if (val == null || ptLow == null || ptHigh == null || (ptHigh as number) === (ptLow as number)) return 50;
    return Math.min(100, Math.max(0, ((val as number - (ptLow as number)) / ((ptHigh as number) - (ptLow as number))) * 100));
  }
  const nowPtPct  = ptPos(cur2);
  const meanPtPct = ptPos(ptMean);

  // Reddit + insider
  const redditRank = reddit.current_rank as number | null | undefined;
  const mspr = insider.latest_mspr as number | null | undefined;
  const msprPct = mspr != null ? Math.min(100, Math.max(0, ((mspr + 100) / 200) * 100)) : 50;
  const msprColor = mspr == null ? 'var(--tx2)' : mspr >= 0 ? 'var(--green)' : 'var(--red)';

  const sentimentTag = sentScore == null ? { label: 'Neutral', cls: styles.tNeu }
    : sentScore >= 0.2 ? { label: 'Bullish', cls: styles.tBull }
    : sentScore >= -0.1 ? { label: 'Neutral', cls: styles.tNeu }
    : { label: 'Bearish', cls: styles.tBear };

  return (
    <div className={styles.pillar}>
      <div className={styles.pillarHeader}>
        <span className={styles.pillarPip} style={{ background: 'var(--green)', boxShadow: '0 0 6px var(--green)' }} />
        <span className={styles.pillarName}>Sentiment</span>
        <span className={`${styles.tag} ${sentimentTag.cls}`}>{sentimentTag.label}</span>
      </div>
      <div className={styles.pillarBody}>

        {/* Cell 1: Analyst consensus */}
        {hasAnalyst && <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Analyst consensus</div>
          <div className={styles.cellChart}>
            {hasGradeCounts && (
              <>
                <div className={styles.analystBar}>
                  <div className={styles.abBuy}  style={{ width: `${buyPctBar}%` }}/>
                  <div className={styles.abHold} style={{ width: `${holdPctBar}%` }}/>
                  <div className={styles.abSell} style={{ width: `${sellPctBar}%` }}/>
                </div>
                <div className={styles.analystLegend}>
                  <div className={styles.alItem}>
                    <div className={styles.alDot} style={{ background: 'var(--green)' }}/>
                    <span style={{ color: 'var(--tx3)' }}>Buy</span>
                    <span style={{ color: 'var(--tx1)' }}>{buyTotal || '—'}</span>
                  </div>
                  <div className={styles.alItem}>
                    <div className={styles.alDot} style={{ background: 'var(--amber)' }}/>
                    <span style={{ color: 'var(--tx3)' }}>Hold</span>
                    <span style={{ color: 'var(--tx1)' }}>{holdTotal || '—'}</span>
                  </div>
                  <div className={styles.alItem}>
                    <div className={styles.alDot} style={{ background: 'var(--red)' }}/>
                    <span style={{ color: 'var(--tx3)' }}>Sell</span>
                    <span style={{ color: 'var(--tx1)' }}>{sellTotal || '—'}</span>
                  </div>
                </div>
              </>
            )}
            <div className={styles.analystVerdict} style={{ color: verdictColor }}>{consensus ?? '—'}</div>
            <div className={styles.analystCount}>{totalAnalysts ? `${totalAnalysts} analysts` : '—'}</div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            {hasGradeCounts ? (
              <>
                <div className={styles.numRow}>
                  <span className={styles.nrName}>Strong Buy</span>
                  <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{strongBuy}</span>
                  <div className={styles.nrTag}/>
                </div>
                <div className={styles.numRow}>
                  <span className={styles.nrName}>Buy</span>
                  <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{buyCount}</span>
                  <div className={styles.nrTag}/>
                </div>
                <div className={styles.numRow}>
                  <span className={styles.nrName}>Hold</span>
                  <span className={styles.nrVal} style={{ color: 'var(--amber)' }}>{holdCount}</span>
                  <div className={styles.nrTag}/>
                </div>
                <div className={styles.numRow}>
                  <span className={styles.nrName}>Sell</span>
                  <span className={styles.nrVal} style={{ color: 'var(--red)' }}>{sellCount}</span>
                  <div className={styles.nrTag}/>
                </div>
              </>
            ) : (
              <div style={{ padding: '8px 0', fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--tx3)' }}>
                Per-grade breakdown unavailable
              </div>
            )}
            <div className={styles.numRow}>
              <span className={styles.nrName}>Mean score</span>
              <span className={styles.nrVal} style={{ color: verdictColor }}>
                {analyst.mean_score != null ? `${(analyst.mean_score as number).toFixed(2)} / 5` : '—'}
              </span>
              <div className={styles.nrTag}>
                <span className={`${styles.tag} ${tagClass(consensus)}`}>{consensus ?? 'N/A'}</span>
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Total analysts</span>
              <span className={styles.nrVal}>{totalAnalysts || '—'}</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>}

        {/* Cell 2: Price target range */}
        {hasAnalyst && <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Price target range</div>
          <div className={styles.cellChart}>
            <div className={styles.ptTrack}>
              <div className={styles.ptFill} style={{ left: '0%', width: '100%' }}/>
              <div className={styles.ptLblTop} style={{ left: '0%', color: 'var(--red)' }}>Low</div>
              <div className={styles.ptNow} style={{ left: `${nowPtPct}%` }}/>
              <div style={{ position: 'absolute', left: `${nowPtPct}%`, top: 13, transform: 'translateX(-50%)', fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--tx2)', whiteSpace: 'nowrap' }}>Now</div>
              <div className={styles.ptMeanLine} style={{ left: `${meanPtPct}%` }}/>
              <div className={styles.ptLblTop} style={{ left: `${meanPtPct}%`, color: 'var(--blue)' }}>Mean</div>
              <div className={styles.ptLblTop} style={{ left: '100%', transform: 'translateX(-100%)', color: 'var(--green)' }}>High</div>
            </div>
            <div className={styles.ptVals} style={{ marginTop: 18 }}>
              <div>
                <div className={styles.ptVLbl}>Low</div>
                <div className={styles.ptVVal} style={{ color: 'var(--red)' }}>{ptLow != null ? `$${(ptLow as number).toFixed(0)}` : '—'}</div>
              </div>
              <div>
                <div className={styles.ptVLbl}>Now</div>
                <div className={styles.ptVVal}>{cur2 != null ? `$${cur2.toFixed(0)}` : '—'}</div>
              </div>
              <div>
                <div className={styles.ptVLbl}>Mean</div>
                <div className={styles.ptVVal} style={{ color: 'var(--blue)' }}>{ptMean != null ? `$${(ptMean as number).toFixed(0)}` : '—'}</div>
              </div>
              <div>
                <div className={styles.ptVLbl}>High</div>
                <div className={styles.ptVVal} style={{ color: 'var(--green)' }}>{ptHigh != null ? `$${(ptHigh as number).toFixed(0)}` : '—'}</div>
              </div>
            </div>
            <div className={styles.ptUpside}>
              <span className={styles.ptUpsideLbl}>Upside to mean target</span>
              <span className={styles.ptUpsideVal}>
                {upside != null ? `${upside >= 0 ? '+' : ''}${upside.toFixed(1)}%` : '—'}
              </span>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Current price</span>
              <span className={styles.nrVal}>{cur2 != null ? `$${cur2.toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Low target</span>
              <span className={styles.nrVal} style={{ color: 'var(--red)' }}>{ptLow != null ? `$${(ptLow as number).toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Mean target</span>
              <span className={styles.nrVal} style={{ color: 'var(--blue)' }}>{ptMean != null ? `$${(ptMean as number).toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}>
                {upside != null && (
                  <span className={`${styles.tag} ${upside >= 0 ? styles.tBull : styles.tBear}`}>
                    {upside >= 0 ? '+' : ''}{upside.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Median target</span>
              <span className={styles.nrVal} style={{ color: 'var(--blue)' }}>{ptMedian != null ? `$${(ptMedian as number).toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>High target</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{ptHigh != null ? `$${(ptHigh as number).toFixed(2)}` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>}

        {/* Cell 3: News sentiment */}
        <div className={styles.pCell}>
          <div className={styles.pCellLabel}>News sentiment</div>
          <div className={styles.cellChart}>
            <div className={styles.newsTop}>
              <div className={styles.donutWrap}>
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="28" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10"/>
                  <circle cx="40" cy="40" r="28" fill="none" stroke={sentColor} strokeWidth="10"
                    strokeDasharray={sentCircum.toFixed(1)} strokeDashoffset={sentOffset.toFixed(1)}
                    strokeLinecap="round" transform="rotate(-90 40 40)"/>
                </svg>
                <div className={styles.donutCenter}>
                  <span className={styles.donutScore} style={{ color: sentColor }}>
                    {sentScore != null ? `${sentScore >= 0 ? '+' : ''}${sentScore.toFixed(2)}` : '—'}
                  </span>
                  <span className={styles.donutLbl}>score</span>
                </div>
              </div>
              <div className={styles.sentRows}>
                <div className={styles.sentRow}>
                  <div className={styles.sentDot} style={{ background: 'var(--green)' }}/>
                  <span className={styles.sentName}>Bull</span>
                  <div className={styles.sentBarBg}><div className={styles.sentBarFill} style={{ width: `${bullPct}%`, background: 'var(--green)' }}/></div>
                  <span className={styles.sentNum}>{news.bullish_count ?? 0}</span>
                </div>
                <div className={styles.sentRow}>
                  <div className={styles.sentDot} style={{ background: 'var(--amber)' }}/>
                  <span className={styles.sentName}>Neut</span>
                  <div className={styles.sentBarBg}><div className={styles.sentBarFill} style={{ width: `${neutPct}%`, background: 'var(--amber)' }}/></div>
                  <span className={styles.sentNum}>{news.neutral_count ?? 0}</span>
                </div>
                <div className={styles.sentRow}>
                  <div className={styles.sentDot} style={{ background: 'var(--red)' }}/>
                  <span className={styles.sentName}>Bear</span>
                  <div className={styles.sentBarBg}><div className={styles.sentBarFill} style={{ width: `${bearPct}%`, background: 'var(--red)' }}/></div>
                  <span className={styles.sentNum}>{news.bearish_count ?? 0}</span>
                </div>
              </div>
            </div>
            <span className={`${styles.tag} ${sentimentTag.cls}`}>{news.overall_sentiment ?? sentimentTag.label}</span>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Sentiment score</span>
              <span className={styles.nrVal} style={{ color: sentColor }}>
                {sentScore != null ? `${sentScore >= 0 ? '+' : ''}${sentScore.toFixed(2)}` : '—'}
              </span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${sentimentTag.cls}`}>{sentimentTag.label}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Bullish articles</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{news.bullish_count ?? '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Neutral articles</span>
              <span className={styles.nrVal} style={{ color: 'var(--amber)' }}>{news.neutral_count ?? '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Bearish articles</span>
              <span className={styles.nrVal} style={{ color: 'var(--red)' }}>{news.bearish_count ?? '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Bull ratio</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{totalArticles > 0 ? `${bullPct}%` : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
          </div>
        </div>

        {/* Cell 4: Reddit & Insider */}
        {(hasInsider || hasReddit) && <div className={styles.pCell}>
          <div className={styles.pCellLabel}>Reddit &amp; insider activity</div>
          <div className={styles.cellChart}>
            <div className={styles.riGrid}>
              <div>
                <div className={styles.riLbl}>Reddit rank</div>
                <div className={styles.riRank}>{redditRank != null ? `#${redditRank}` : '—'}</div>
                <span className={`${styles.tag} ${tagClass(reddit.momentum_signal)}`}>{reddit.momentum_signal ?? 'N/A'}</span>
                <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--tx3)', marginTop: 5 }}>of all stocks today</div>
              </div>
              <div>
                <div className={styles.riLbl}>Insider MSPR</div>
                <div className={styles.msprBig} style={{ color: msprColor }}>
                  {mspr != null ? `${mspr >= 0 ? '+' : ''}${mspr.toFixed(0)}` : '—'}
                </div>
                <div className={styles.msprTrack}>
                  <div className={styles.msprThumb} style={{ left: `${msprPct}%`, boxShadow: `0 0 0 1.5px ${msprColor}` }}/>
                </div>
                <div className={styles.msprAxis}><span>Sell</span><span>Buy</span></div>
                <span className={`${styles.tag} ${tagClass(insider.signal)}`}>{insider.signal ?? 'N/A'}</span>
              </div>
            </div>
          </div>
          <div className={styles.cellDivider}/>
          <div className={styles.numTable}>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Reddit rank</span>
              <span className={styles.nrVal} style={{ color: 'var(--green)' }}>{redditRank != null ? `#${redditRank}` : '—'}</span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${tagClass(reddit.momentum_signal)}`}>{reddit.momentum_signal ?? 'N/A'}</span></div>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Mentions (24h)</span>
              <span className={styles.nrVal}>{reddit.mentions_24h != null ? (reddit.mentions_24h as number).toLocaleString() : '—'}</span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Mention change</span>
              <span className={styles.nrVal} style={{ color: (reddit.mention_change_percent ?? 0) >= 0 ? 'var(--green)' : 'var(--red)' }}>
                {reddit.mention_change_percent != null
                  ? `${(reddit.mention_change_percent as number) >= 0 ? '+' : ''}${(reddit.mention_change_percent as number).toFixed(0)}%`
                  : '—'}
              </span>
              <div className={styles.nrTag}/>
            </div>
            <div className={styles.numRow}>
              <span className={styles.nrName}>Insider MSPR</span>
              <span className={styles.nrVal} style={{ color: msprColor }}>
                {mspr != null ? `${mspr >= 0 ? '+' : ''}${mspr.toFixed(1)}` : '—'}
              </span>
              <div className={styles.nrTag}><span className={`${styles.tag} ${tagClass(insider.signal)}`}>{insider.signal ?? 'N/A'}</span></div>
            </div>
          </div>
        </div>}

      </div>
    </div>
  );
}
