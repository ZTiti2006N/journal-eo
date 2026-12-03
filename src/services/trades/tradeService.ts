import {
  collection,
  doc,
  type DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  Timestamp,
  where,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type {
  TradeHistoryFilters,
  TradeHistoryPage,
  SymbolContractSpec,
  TradeDirection,
  TradeDocument,
  TradeInput,
  TradeRecord,
  TradeResult,
  TradeImage,
} from '@/types/trades/trade.types';
import { normalizeTradeSymbol } from '@/utils/tradeSymbol';

export const TRADE_HISTORY_PAGE_SIZE = 20;
const TRADE_HISTORY_CACHE_TTL_MS = 60 * 1000;
const MAX_TRADE_HISTORY_CACHE_ENTRIES = 100;

interface TradeHistoryCacheEntry {
  uid: string;
  expiresAt: number;
  page: TradeHistoryPage;
}

interface TradeHistoryRequest {
  uid: string;
  promise: Promise<TradeHistoryPage>;
}

const tradeHistoryCache = new Map<string, TradeHistoryCacheEntry>();
const tradeHistoryRequests = new Map<string, TradeHistoryRequest>();
const tradeHistoryVersions = new Map<string, number>();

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

function getTimestampCacheKey(value: Timestamp | null): number | null {
  if (!value) {
    return null;
  }
  const milliseconds = value.toDate().getTime();
  return Math.floor(milliseconds / 60_000);
}

function getTradeHistoryCacheKey(
  filters: TradeHistoryFilters,
  cursor: QueryDocumentSnapshot<DocumentData> | null,
): string {
  return JSON.stringify([
    filters.symbolPrefix.trim().toUpperCase(),
    filters.type,
    filters.result,
    filters.strategy.trim(),
    getTimestampCacheKey(filters.startAt),
    getTimestampCacheKey(filters.endAt),
    filters.sortBy,
    filters.sortDirection,
    cursor?.id ?? null,
  ]);
}

function copyTradeHistoryPage(page: TradeHistoryPage): TradeHistoryPage {
  return { ...page, trades: [...page.trades] };
}

export function invalidateTradeHistoryCache(uid: string): void {
  tradeHistoryVersions.set(uid, (tradeHistoryVersions.get(uid) ?? 0) + 1);
  for (const [key, entry] of tradeHistoryCache) {
    if (entry.uid === uid) {
      tradeHistoryCache.delete(key);
    }
  }
  for (const [key, request] of tradeHistoryRequests) {
    if (request.uid === uid) {
      tradeHistoryRequests.delete(key);
    }
  }
}

export function getTradeImages(trade: Pick<TradeInput, 'imageUrls' | 'imagePublicIds'>): TradeImage[] {
  if (!Array.isArray(trade.imageUrls)) {
    throw new Error('trades/images-invalid');
  }
  const imagePublicIds = Array.isArray(trade.imagePublicIds) ? trade.imagePublicIds : [];
  return trade.imageUrls.map((secureUrl, index) => {
    if (typeof secureUrl !== 'string') {
      throw new Error('trades/images-invalid');
    }
    const publicId = imagePublicIds[index];
    if (typeof publicId !== 'string' && publicId !== null && publicId !== undefined) {
      throw new Error('trades/images-invalid');
    }
    return {
      secureUrl,
      publicId: typeof publicId === 'string' ? publicId : null,
    };
  });
}

export async function getTradingAccountTrades(uid: string, accountId: string): Promise<TradeRecord[]> {
  const firestore = requireDb();
  const tradesQuery = query(
    collection(firestore, 'trades'),
    where('userId', '==', uid),
    where('accountId', '==', accountId),
    orderBy('openedAt', 'desc'),
  );
  const snapshot = await getDocs(tradesQuery);

  return snapshot.docs.map((tradeDoc) => ({
    id: tradeDoc.id,
    ...(tradeDoc.data() as TradeDocument),
  }));
}

export async function getTradingAccountTradesPage(
  uid: string,
  accountId: string,
  filters: TradeHistoryFilters,
  cursor: QueryDocumentSnapshot<DocumentData> | null = null,
): Promise<TradeHistoryPage> {
  const firestore = requireDb();
  const cacheKey = `${uid}:${accountId}:${getTradeHistoryCacheKey(filters, cursor)}`;
  const cacheEntry = tradeHistoryCache.get(cacheKey);
  if (cacheEntry?.uid === uid && cacheEntry.expiresAt > Date.now()) {
    tradeHistoryCache.delete(cacheKey);
    tradeHistoryCache.set(cacheKey, cacheEntry);
    return copyTradeHistoryPage(cacheEntry.page);
  }
  if (cacheEntry) {
    tradeHistoryCache.delete(cacheKey);
  }

  const existingRequest = tradeHistoryRequests.get(cacheKey);
  if (existingRequest?.uid === uid) {
    return copyTradeHistoryPage(await existingRequest.promise);
  }

  const version = tradeHistoryVersions.get(uid) ?? 0;
  const request = (async (): Promise<TradeHistoryPage> => {
    const constraints: QueryConstraint[] = [where('userId', '==', uid), where('accountId', '==', accountId)];
    const symbolPrefix = filters.symbolPrefix.trim().toUpperCase();

    if (symbolPrefix) {
      constraints.push(where('symbol', '>=', symbolPrefix), where('symbol', '<=', `${symbolPrefix}\uf8ff`));
    }
    if (filters.type) {
      constraints.push(where('type', '==', filters.type));
    }
    if (filters.result) {
      constraints.push(where('result', '==', filters.result));
    }
    if (filters.strategy.trim()) {
      constraints.push(where('strategy', '==', filters.strategy.trim()));
    }
    if (filters.startAt) {
      constraints.push(where('openedAt', '>=', filters.startAt));
    }
    if (filters.endAt) {
      constraints.push(where('openedAt', '<=', filters.endAt));
    }

    constraints.push(orderBy(filters.sortBy, filters.sortDirection));
    if (filters.sortBy === 'profit') {
      constraints.push(orderBy('openedAt', 'desc'));
    }
    if (symbolPrefix) {
      constraints.push(orderBy('symbol', 'asc'));
    }
    if (cursor) {
      constraints.push(startAfter(cursor));
    }
    constraints.push(limit(TRADE_HISTORY_PAGE_SIZE + 1));

    const tradesQuery = query(collection(firestore, 'trades'), ...constraints);
    const snapshot = await getDocs(tradesQuery);
    const pageDocuments = snapshot.docs.slice(0, TRADE_HISTORY_PAGE_SIZE);
    const page: TradeHistoryPage = {
      trades: pageDocuments.map((tradeDoc) => ({
        id: tradeDoc.id,
        ...(tradeDoc.data() as TradeDocument),
      })),
      nextCursor:
        snapshot.docs.length > TRADE_HISTORY_PAGE_SIZE ? (pageDocuments[pageDocuments.length - 1] ?? null) : null,
      hasMore: snapshot.docs.length > TRADE_HISTORY_PAGE_SIZE,
    };

    if ((tradeHistoryVersions.get(uid) ?? 0) === version) {
      tradeHistoryCache.set(cacheKey, {
        uid,
        expiresAt: Date.now() + TRADE_HISTORY_CACHE_TTL_MS,
        page,
      });
      if (tradeHistoryCache.size > MAX_TRADE_HISTORY_CACHE_ENTRIES) {
        const oldestKey = tradeHistoryCache.keys().next().value;
        if (oldestKey) {
          tradeHistoryCache.delete(oldestKey);
        }
      }
    }
    return page;
  })();
  const requestEntry = { uid, promise: request };
  tradeHistoryRequests.set(cacheKey, requestEntry);

  try {
    return copyTradeHistoryPage(await request);
  } finally {
    if (tradeHistoryRequests.get(cacheKey) === requestEntry) {
      tradeHistoryRequests.delete(cacheKey);
    }
  }
}

export async function getTradeById(uid: string, accountId: string, tradeId: string): Promise<TradeRecord | null> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, 'trades', tradeId));
  if (!snapshot.exists()) {
    return null;
  }

  const trade = {
    id: snapshot.id,
    ...(snapshot.data() as TradeDocument),
  };
  return trade.userId === uid && trade.accountId === accountId ? trade : null;
}

function getRealizedProfit(trade: Pick<TradeDocument, 'result' | 'profit'>): number {
  return trade.result === 'OPEN' ? 0 : trade.profit;
}

function getCurrentCapital(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('trading-accounts/invalid-current-capital');
  }
  return value;
}

export async function createTrade(uid: string, accountId: string, input: TradeInput): Promise<string> {
  const firestore = requireDb();
  const timestamp = serverTimestamp();
  const normalizedProfit = input.result === 'OPEN' ? 0 : input.profit;
  const normalizedSymbol = normalizeTradeSymbol(input.symbol);
  const accountRef = doc(firestore, 'tradingAccounts', accountId);
  const tradeRef = doc(collection(firestore, 'trades'));
  const notificationRef = doc(collection(firestore, 'users', uid, 'notifications'));
  await runTransaction(firestore, async (transaction) => {
    const accountSnapshot = await transaction.get(accountRef);
    if (!accountSnapshot.exists() || accountSnapshot.data().userId !== uid) {
      throw new Error('trading-accounts/not-found');
    }

    transaction.set(tradeRef, {
      ...input,
      userId: uid,
      accountId,
      symbol: normalizedSymbol,
      profit: normalizedProfit,
      closedAt: input.result === 'OPEN' ? null : (input.closedAt ?? Timestamp.now()),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    transaction.update(accountRef, {
      currentCapital: getCurrentCapital(accountSnapshot.data().currentCapital) + normalizedProfit,
    });
    transaction.set(notificationRef, {
      title: 'Trade enregistré',
      message: `${normalizedSymbol} a été ajouté à votre journal.`,
      type: 'trade',
      read: false,
      createdAt: timestamp,
    });
  });
  invalidateTradeHistoryCache(uid);

  return tradeRef.id;
}

export async function updateTrade(uid: string, accountId: string, tradeId: string, input: TradeInput): Promise<void> {
  const firestore = requireDb();
  const normalizedProfit = input.result === 'OPEN' ? 0 : input.profit;
  const normalizedSymbol = normalizeTradeSymbol(input.symbol);
  const tradeRef = doc(firestore, 'trades', tradeId);
  const accountRef = doc(firestore, 'tradingAccounts', accountId);
  await runTransaction(firestore, async (transaction) => {
    const [tradeSnapshot, accountSnapshot] = await Promise.all([
      transaction.get(tradeRef),
      transaction.get(accountRef),
    ]);
    if (!tradeSnapshot.exists() || !accountSnapshot.exists()) {
      throw new Error('trades/not-found');
    }
    const existingTrade = tradeSnapshot.data() as TradeDocument;
    if (existingTrade.userId !== uid || existingTrade.accountId !== accountId || accountSnapshot.data().userId !== uid) {
      throw new Error('trades/not-found');
    }

    const updatedAt = serverTimestamp();
    transaction.update(accountRef, {
      currentCapital:
        getCurrentCapital(accountSnapshot.data().currentCapital) +
        normalizedProfit -
        getRealizedProfit(existingTrade),
    });
    transaction.update(tradeRef, {
      ...input,
      userId: uid,
      accountId,
      symbol: normalizedSymbol,
      profit: normalizedProfit,
      closedAt: input.result === 'OPEN' ? null : (input.closedAt ?? Timestamp.now()),
      updatedAt,
    });
  });
  invalidateTradeHistoryCache(uid);
}

export async function updateTradeImages(
  uid: string,
  accountId: string,
  tradeId: string,
  images: TradeImage[],
): Promise<void> {
  const firestore = requireDb();
  await runTransaction(firestore, async (transaction) => {
    const tradeRef = doc(firestore, 'trades', tradeId);
    const tradeSnapshot = await transaction.get(tradeRef);
    if (
      !tradeSnapshot.exists() ||
      tradeSnapshot.data().userId !== uid ||
      tradeSnapshot.data().accountId !== accountId
    ) {
      throw new Error('trades/not-found');
    }
    transaction.update(tradeRef, {
      imageUrls: images.map((image) => image.secureUrl),
      imagePublicIds: images.map((image) => image.publicId),
      updatedAt: serverTimestamp(),
    });
  });
  invalidateTradeHistoryCache(uid);
}

export async function closeTrade(
  uid: string,
  accountId: string,
  tradeId: string,
  payload: {
    exitPrice: number | null;
    profit: number;
    result: Exclude<TradeResult, 'OPEN'>;
    closedAt?: Timestamp;
  },
): Promise<void> {
  const firestore = requireDb();
  const tradeRef = doc(firestore, 'trades', tradeId);
  const accountRef = doc(firestore, 'tradingAccounts', accountId);
  await runTransaction(firestore, async (transaction) => {
    const [tradeSnapshot, accountSnapshot] = await Promise.all([
      transaction.get(tradeRef),
      transaction.get(accountRef),
    ]);
    if (!tradeSnapshot.exists() || !accountSnapshot.exists()) {
      throw new Error('trades/not-found');
    }
    const existingTrade = tradeSnapshot.data() as TradeDocument;
    if (
      existingTrade.userId !== uid ||
      existingTrade.accountId !== accountId ||
      accountSnapshot.data().userId !== uid
    ) {
      throw new Error('trades/not-found');
    }

    transaction.update(accountRef, {
      currentCapital:
        getCurrentCapital(accountSnapshot.data().currentCapital) +
        payload.profit -
        getRealizedProfit(existingTrade),
    });
    transaction.update(tradeRef, {
      exitPrice: payload.exitPrice,
      profit: payload.profit,
      result: payload.result,
      closedAt: payload.closedAt ?? Timestamp.now(),
      updatedAt: serverTimestamp(),
    });
  });
  invalidateTradeHistoryCache(uid);
}

export async function deleteTrade(uid: string, accountId: string, tradeId: string): Promise<void> {
  const firestore = requireDb();
  const tradeRef = doc(firestore, 'trades', tradeId);
  const accountRef = doc(firestore, 'tradingAccounts', accountId);
  await runTransaction(firestore, async (transaction) => {
    const [tradeSnapshot, accountSnapshot] = await Promise.all([
      transaction.get(tradeRef),
      transaction.get(accountRef),
    ]);
    if (!tradeSnapshot.exists() || !accountSnapshot.exists()) {
      throw new Error('trades/not-found');
    }
    const existingTrade = tradeSnapshot.data() as TradeDocument;
    if (
      existingTrade.userId !== uid ||
      existingTrade.accountId !== accountId ||
      accountSnapshot.data().userId !== uid
    ) {
      throw new Error('trades/not-found');
    }

    transaction.update(accountRef, {
      currentCapital: getCurrentCapital(accountSnapshot.data().currentCapital) - getRealizedProfit(existingTrade),
    });
    transaction.delete(tradeRef);
  });
  invalidateTradeHistoryCache(uid);
}
