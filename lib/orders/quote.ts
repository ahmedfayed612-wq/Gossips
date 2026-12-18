/** Ready-time quote: average prep x orders ahead, spread across baristas, with a minimum. */
export type QuoteInput = {
  openOrders: number;
  avgPrepMinutes: number;
  minQuoteMinutes: number;
  parallelBaristas: number;
  rushThreshold: number;
  rushExtraMinutes: number;
};

export function quoteMinutes(q: QuoteInput): number {
  const parallel = Math.max(1, q.parallelBaristas);
  const base = Math.ceil(((q.openOrders + 1) * q.avgPrepMinutes) / parallel);
  const rush = q.openOrders >= q.rushThreshold ? q.rushExtraMinutes : 0;
  return Math.max(q.minQuoteMinutes, base + rush);
}

export function isPickupPaused(pausedUntil: Date | string | null | undefined, now = new Date()): boolean {
  return !!pausedUntil && new Date(pausedUntil).getTime() > now.getTime();
}
