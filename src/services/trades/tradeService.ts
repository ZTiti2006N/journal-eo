import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type {
  SymbolContractSpec,
  TradeDirection,
  TradeDocument,
  TradeInput,
  TradeRecord,
  TradeResult,
} from '@/types/trades/trade.types';

export const SYMBOL_CONTRACT_SPECS: Record<string, SymbolContractSpec> = {
  EURUSD: { symbol: 'EURUSD', contractSize: 100000, pipSize: 0.0001, quoteCurrency: 'USD' },
  GBPUSD: { symbol: 'GBPUSD', contractSize: 100000, pipSize: 0.0001, quoteCurrency: 'USD' },
  XAUUSD: { symbol: 'XAUUSD', contractSize: 100, pipSize: 0.01, quoteCurrency: 'USD' },
  BTCUSD: { symbol: 'BTCUSD', contractSize: 1, pipSize: 1, quoteCurrency: 'USD' },
};

export function getSymbolContractSpec(symbol: string): SymbolContractSpec | null {
  const normalized = symbol.trim().toUpperCase();
  return SYMBOL_CONTRACT_SPECS[normalized] ?? null;
}

export function estimateTradeProfit(params: {
  symbol: string;
  type: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  lotSize: number;
}): number | null {
  const spec = getSymbolContractSpec(params.symbol);
  if (!spec || params.entryPrice <= 0 || params.exitPrice <= 0 || params.lotSize <= 0) {
    return null;
  }

  const priceDelta =
    params.type === 'BUY' ? params.exitPrice - params.entryPrice : params.entryPrice - params.exitPrice;
  return Number((priceDelta * spec.contractSize * params.lotSize).toFixed(2));
}

function requireDb() {
  if (!db) {
    throw new Error('firebase/not-configured');
  }
  return db;
}

export async function getUserTrades(uid: string): Promise<TradeRecord[]> {
  const firestore = requireDb();
  const tradesQuery = query(collection(firestore, 'users', uid, 'trades'), orderBy('openedAt', 'desc'));
  const snapshot = await getDocs(tradesQuery);

  return snapshot.docs.map((tradeDoc) => ({
    id: tradeDoc.id,
    ...(tradeDoc.data() as TradeDocument),
  }));
}

export async function getTradeById(uid: string, tradeId: string): Promise<TradeRecord | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, 'users', uid, 'trades', tradeId));
  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...(snapshot.data() as TradeDocument),
  };
}

export async function createTrade(uid: string, input: TradeInput): Promise<string> {
  const firestore = requireDb();
  const timestamp = serverTimestamp();
  const normalizedProfit = input.result === 'OPEN' ? 0 : input.profit;

  const docRef = await addDoc(collection(firestore, 'users', uid, 'trades'), {
    ...input,
    symbol: input.symbol.trim().toUpperCase(),
    profit: normalizedProfit,
    closedAt: input.result === 'OPEN' ? null : input.closedAt ?? Timestamp.now(),
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  return docRef.id;
}

export async function updateTrade(uid: string, tradeId: string, input: TradeInput): Promise<void> {
  const firestore = requireDb();
  const normalizedProfit = input.result === 'OPEN' ? 0 : input.profit;

  await updateDoc(doc(firestore, 'users', uid, 'trades', tradeId), {
    ...input,
    symbol: input.symbol.trim().toUpperCase(),
    profit: normalizedProfit,
    closedAt: input.result === 'OPEN' ? null : input.closedAt ?? Timestamp.now(),
    updatedAt: serverTimestamp(),
  });
}

export async function closeTrade(
  uid: string,
  tradeId: string,
  payload: {
    exitPrice: number | null;
    profit: number;
    result: Exclude<TradeResult, 'OPEN'>;
    closedAt?: Timestamp;
  },
): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid, 'trades', tradeId), {
    exitPrice: payload.exitPrice,
    profit: payload.profit,
    result: payload.result,
    closedAt: payload.closedAt ?? Timestamp.now(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteTrade(uid: string, tradeId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'users', uid, 'trades', tradeId));
}
