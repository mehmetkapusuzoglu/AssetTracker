/**
 * Portfolio activity / "işlem geçmişi".
 * Web has no Transaction model; we derive buys from holdings and
 * append local add/edit/delete events for a richer mobile log.
 */
export type ActivityKind = 'buy' | 'add' | 'edit' | 'delete' | 'import' | 'sync';

export type ActivityEvent = {
  id: string;
  kind: ActivityKind;
  assetId?: string;
  type: string;
  symbol: string;
  name: string;
  quantity?: number;
  price?: number;
  currency?: string;
  /** ISO or YYYY-MM-DD */
  date: string;
  note?: string;
};
