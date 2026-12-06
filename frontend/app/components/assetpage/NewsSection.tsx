import type { SentimentArticle } from '@/lib/types';
import { timeAgo } from '@/lib/format';
import FadeIn from '@/app/components/shared/FadeIn';
import styles from './AssetPage.module.css';
import { formatSentimentLabel, tagClass } from './helpers';

interface NewsSectionProps {
  /** Already capped by the caller */
  articles: SentimentArticle[];
}

/* Recent ticker-relevant headlines with their sentiment tag. */
export default function NewsSection({ articles }: NewsSectionProps) {
  return (
    <FadeIn delay={60}>
    <div className={styles.section}>
      <div className={styles.secLabel}>Recent news</div>
      <div className={styles.newsList}>
        {articles.length > 0 ? articles.map((article, i) => (
          <a
            key={i}
            className={styles.newsRow}
            href={article.url ?? '#'}
            target="_blank"
            rel="noopener noreferrer"
          >
            <div>
              <div className={styles.newsTitle}>{article.title}</div>
              <div className={styles.newsMeta}>
                <span>{article.source}</span>
                <span>{timeAgo(article.published_at)}</span>
              </div>
            </div>
            <span className={`${styles.tag} ${tagClass(article.sentiment_label)}`}>
              {formatSentimentLabel(article.sentiment_label)}
            </span>
          </a>
        )) : (
          <div className={styles.newsEmpty}>
            News data refreshes daily — check back during market hours.
          </div>
        )}
      </div>
    </div>
    </FadeIn>
  );
}
