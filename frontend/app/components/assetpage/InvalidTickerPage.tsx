import Link from 'next/link';
import NavSearch from '@/app/components/shared/NavSearch';
import styles from './AssetPage.module.css';

/* Shown when the backend answers 404 invalid_ticker. */
export default function InvalidTickerPage({ ticker }: { ticker: string }) {
  return (
    <div className={styles.page}>
      <nav className={styles.navOuter}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoWord}>SentientMarkets</span>
            <span className={styles.logoTld}>.ai</span>
          </Link>
          <NavSearch />
        </div>
      </nav>
      <div style={{
        maxWidth: 480, margin: '120px auto 0', padding: '0 32px',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
        textAlign: 'center', fontFamily: "'Geist Mono', monospace",
      }}>
        <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '1.6px', color: '#4a5568' }}>
          Ticker not found
        </div>
        <div style={{ fontSize: 32, fontWeight: 700, color: '#f0f4ff', letterSpacing: '-0.5px' }}>
          {ticker}
        </div>
        <div style={{ fontSize: 13, color: '#4a5568', lineHeight: 1.6, maxWidth: 340 }}>
          We couldn&apos;t find any market data for this ticker. It may be invalid, misspelled, or delisted.
        </div>
        <Link
          href="/"
          style={{
            marginTop: 12, padding: '10px 24px',
            border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8,
            color: '#8c9ab5', textDecoration: 'none',
            fontSize: 13, fontFamily: "'Geist', system-ui, sans-serif",
          }}
        >
          ← Search again
        </Link>
      </div>
    </div>
  );
}
