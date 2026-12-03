import type { DocumentData, QueryDocumentSnapshot, Timestamp } from 'firebase/firestore';

export type TradeDirection = 'BUY' | 'SELL';
export type TradeResult = 'WIN' | 'LOSS' | 'BREAK_EVEN' | 'OPEN';

export interface TradeImage {
  secureUrl: string;
  publicId: string | null;
}

export interface TradeInput {
  symbol: string;
  type: TradeDirection;
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  lotSize: number;
  profit: number;
  result: TradeResult;
  strategy: string;
  note: string;
  imageUrls: string[];
  imagePublicIds?: (string | null)[];
  openedAt: Timestamp;
  closedAt: Timestamp | null;
}

export interface TradeDocument extends TradeInput {
  userId: string;
  accountId: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TradeRecord extends TradeDocument {
  id: string;
}

export type TradeHistorySortField = 'openedAt' | 'profit';
export type TradeSortDirection = 'asc' | 'desc';

export interface TradeHistoryFilters {
  symbolPrefix: string;
  type: TradeDirection | null;
  result: TradeResult | null;
  strategy: string;
  startAt: Timestamp | null;
  endAt: Timestamp | null;
  sortBy: TradeHistorySortField;
  sortDirection: TradeSortDirection;
}

export interface TradeHistoryPage {
  trades: TradeRecord[];
  nextCursor: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export interface SymbolContractSpec {
  symbol: string;
  contractSize: number;
  pipSize: number;
  quoteCurrency: string;
}
