/* Formatting and tag-colour helpers shared by the AssetPage sections. */
import styles from './AssetPage.module.css';

export function fmt(n: number | null | undefined, decimals = 2): string {
  if (n == null) return '—';
  return n.toFixed(decimals);
}

export function fmtPct(n: number | null | undefined): string {
  if (n == null) return '—';
  const sign = n >= 0 ? '+' : '';
  return `${sign}${n.toFixed(2)}%`;
}

export function fmtLargeNum(n: number | null | undefined): string {
  if (n == null) return '—';
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9)  return `${sign}$${(abs / 1e9).toFixed(1)}B`;
  if (abs >= 1e6)  return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function fmtShares(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n >= 1e9)  return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6)  return `${(n / 1e6).toFixed(0)}M`;
  if (n >= 1e3)  return `${(n / 1e3).toFixed(0)}K`;
  return `${n}`;
}

export function scoreColor(score: number | null | undefined): string {
  if (score == null) return 'var(--amber)';
  if (score >= 65) return 'var(--green)';
  if (score >= 50) return 'var(--amber)';
  return 'var(--red)';
}

export function tagClass(signal: string | null | undefined): string {
  if (!signal) return styles.tNeu;
  const s = signal.toLowerCase();
  if (['bullish','rising','buy','strong','net buying','low','above','near highs','positive','calm','surging'].some(x => s.includes(x))) return styles.tBull;
  if (['bearish','falling','sell','net selling','high','below','near lows','negative','extreme fear','fear'].some(x => s.includes(x))) return styles.tBear;
  return styles.tNeu;
}


export function fmtQuarter(period: string | null | undefined): string {
  if (!period) return '—';
  const d = new Date(period);
  if (Number.isNaN(d.getTime())) return period;
  // Standard calendar quarters: Q1=Jan-Mar, Q2=Apr-Jun, Q3=Jul-Sep, Q4=Oct-Dec
  const q = Math.floor(d.getMonth() / 3) + 1;
  return `Q${q} ${d.getFullYear()}`;
}

export function calcUpside(target: number | null | undefined, current: number | null | undefined): string {
  if (target == null || current == null || current === 0) return '—';
  const pct = ((target - current) / current) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

export function calcUpsideClass(target: number | null | undefined, current: number | null | undefined): string {
  if (target == null || current == null || current === 0) return '';
  return target >= current ? styles.pos : styles.neg;
}

export function truncateTag(label: string | null | undefined): string {
  if (!label) return 'N/A';
  const l = label.toLowerCase();
  if (l.includes('approaching') && l.includes('oversold'))   return 'Near Oversold';
  if (l.includes('approaching') && l.includes('overbought')) return 'Near Overbought';
  if (l.includes('somewhat') && l.includes('bull')) return 'Bullish';
  if (l.includes('somewhat') && l.includes('bear')) return 'Bearish';
  return label;
}

export function formatSentimentLabel(label: string | null | undefined): string {
  if (!label) return 'Neutral';
  const l = label.toLowerCase();
  if (l.includes('somewhat-bull') || l.includes('somewhat bull')) return 'Bullish';
  if (l.includes('somewhat-bear') || l.includes('somewhat bear')) return 'Bearish';
  if (l.includes('bull')) return 'Bullish';
  if (l.includes('bear')) return 'Bearish';
  return 'Neutral';
}


export function fmtMillions(n: number | null | undefined): string {
  if (n == null) return '—';
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString();
}
