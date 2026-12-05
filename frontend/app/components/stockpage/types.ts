/* API response shapes live in lib/types.ts; re-exported here so the
   stockpage components keep one import site. Only view-model types that
   never cross the wire are defined in this file. */
export type {
  SubIndices,
  Driver,
  SentimentFull,
  Composite,
  HistoryPoint,
  HistoryPayload,
} from '@/lib/types';

/* One price observation for the history-chart overlay (t = epoch ms). */
export type PricePoint = {
  t: number;
  close: number;
};
