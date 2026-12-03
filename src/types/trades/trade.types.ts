import type { Timestamp } from 'firebase/firestore';

export type TradeDirection = 'BUY' | 'SELL';
export type TradeResult = 'WIN' | 'LOSS' | 'BREAK_EVEN' | 'OPEN';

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
  openedAt: Timestamp;
  closedAt: Timestamp | null;
}

export interface TradeDocument extends TradeInput {
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface TradeRecord extends TradeDocument {
  id: string;
}

export interface SymbolContractSpec {
  symbol: string;
  contractSize: number;
  pipSize: number;
  quoteCurrency: string;
}
