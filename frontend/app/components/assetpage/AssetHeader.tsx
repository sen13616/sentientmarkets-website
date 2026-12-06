import type { AssetMeta, AssetType, PriceData } from '@/lib/types';
import CountUp from '@/app/components/shared/CountUp';
import styles from './AssetPage.module.css';
import { fmt, fmtPct } from './helpers';

interface AssetHeaderProps {
  ticker: string;
  assetType: AssetType;
  assetMeta: Partial<AssetMeta>;
  companyName: string | null | undefined;
  exchange: string | null | undefined;
  sector: string | null | undefined;
  price: Partial<PriceData>;
}

/* Name / badges row and the price + day-change row at the top of the page. */
export default function AssetHeader({
  ticker,
  assetType,
  assetMeta,
  companyName,
  exchange,
  sector,
  price,
}: AssetHeaderProps) {
  const isCrypto    = assetType === 'crypto';
  const isForex     = assetType === 'forex';
  const isIndex     = assetType === 'index';
  const isCommodity = assetType === 'commodity';

  return (
    <div className={styles.stockHeader}>
      <div className={styles.stockTopRow}>
        <span className={styles.stockTicker}>
          {isIndex
            ? (companyName ?? ticker)
            : (isForex || isCrypto)
              ? (assetMeta.display_name || ticker)
              : ticker}
        </span>
        {isIndex
          ? <span className={styles.stockName}>{ticker}</span>
          : (!isForex && !isCrypto)
            ? <span className={styles.stockName}>{companyName ?? ticker}</span>
            : null}
        <div className={styles.stockBadges}>
          {isForex ? (
            <>
              <span className={styles.stockBadge}>Forex</span>
              {assetMeta.base_currency && <span className={styles.stockBadge}>{assetMeta.base_currency}</span>}
              {assetMeta.quote_currency && <span className={styles.stockBadge}>{assetMeta.quote_currency}</span>}
            </>
          ) : isCrypto ? (
            <span className={styles.stockBadge}>Crypto</span>
          ) : isIndex ? (
            <span className={styles.stockBadge}>Index</span>
          ) : isCommodity ? (
            <span className={styles.stockBadge}>Commodity</span>
          ) : (
            <>
              {exchange && <span className={styles.stockBadge}>{exchange}</span>}
              {sector && <span className={styles.stockBadge}>{sector}</span>}
            </>
          )}
        </div>
      </div>
      <div className={styles.stockPriceRow}>
        <div className={styles.stockPrice}>
          {price.current_price && price.current_price !== 0
            ? <CountUp
                value={price.current_price}
                prefix={isForex ? '' : '$'}
                decimals={isForex ? (assetMeta.price_decimals ?? 4) : 2}
              />
            : <span style={{ fontFamily: 'var(--mono)', fontSize: 32, color: 'var(--tx3)' }}>—</span>
          }
        </div>
        <div className={styles.stockChangeBlock}>
          <div className={styles.stockChange}>
            <span className={(price.change ?? 0) >= 0 ? styles.pos : styles.neg}>
              {(price.change ?? 0) >= 0 ? '▲' : '▼'}
            </span>
            <span className={(price.change ?? 0) >= 0 ? styles.pos : styles.neg}>
              {isForex ? '' : '$'}{Math.abs(price.change ?? 0).toFixed(isForex ? (assetMeta.price_decimals ?? 4) : 2)}
            </span>
            <span className={(price.change ?? 0) >= 0 ? styles.pos : styles.neg}>
              {fmtPct(price.change_percent)}
            </span>
            <span className={styles.changeLabel}>today</span>
          </div>
          {!isForex && !isCrypto && price.post_market_price != null && (
            <div className={styles.afterHours}>
              <span className={styles.ahLabel}>After hours</span>
              <span className={styles.ahPrice}>${fmt(price.post_market_price, 2)}</span>
              <span className={(price.post_market_change_percent ?? 0) >= 0 ? styles.pos : styles.neg}>
                {fmtPct(price.post_market_change_percent)}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
