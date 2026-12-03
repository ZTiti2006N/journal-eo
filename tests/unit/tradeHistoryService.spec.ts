import { Timestamp, type QueryDocumentSnapshot } from 'firebase/firestore';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  getTradingAccountTradesPage,
  invalidateTradeHistoryCache,
  TRADE_HISTORY_PAGE_SIZE,
} from '@/services/trades/tradeService';
import type { TradeHistoryFilters } from '@/types/trades/trade.types';

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  startAfter: vi.fn(),
  where: vi.fn(),
}));

vi.mock('@/infrastructure/firebase/firestore', () => ({
  db: {},
}));

vi.mock('firebase/firestore', async () => {
  return {
    addDoc: vi.fn(),
    collection: firestoreMocks.collection,
    deleteDoc: vi.fn(),
    doc: vi.fn(),
    getDoc: vi.fn(),
    getDocs: firestoreMocks.getDocs,
    limit: firestoreMocks.limit,
    orderBy: firestoreMocks.orderBy,
    query: firestoreMocks.query,
    serverTimestamp: vi.fn(),
    startAfter: firestoreMocks.startAfter,
    Timestamp: class {
      static fromDate(date: Date) {
        return { toDate: () => date };
      }

      static now() {
        return { toDate: () => new Date() };
      }
    },
    updateDoc: vi.fn(),
    where: firestoreMocks.where,
  };
});

describe('trade history query', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    invalidateTradeHistoryCache('user-1');
    firestoreMocks.collection.mockReturnValue({ path: 'trades' });
    firestoreMocks.where.mockImplementation((...args: unknown[]) => ({ kind: 'where', args }));
    firestoreMocks.orderBy.mockImplementation((...args: unknown[]) => ({ kind: 'orderBy', args }));
    firestoreMocks.startAfter.mockImplementation((cursor: unknown) => ({ kind: 'startAfter', cursor }));
    firestoreMocks.limit.mockImplementation((value: number) => ({ kind: 'limit', value }));
    firestoreMocks.query.mockImplementation((...args: unknown[]) => ({ constraints: args }));
  });

  test('combines filters in Firestore and loads one cursor page only', async () => {
    const docs = Array.from({ length: TRADE_HISTORY_PAGE_SIZE + 1 }, (_, index) => ({
      id: `trade-${index}`,
      data: () => ({ symbol: 'XAUUSD', imageUrls: [] }),
    }));
    firestoreMocks.getDocs.mockResolvedValue({ docs });
    const cursor = { id: 'previous-page' } as unknown as QueryDocumentSnapshot;
    const filters: TradeHistoryFilters = {
      symbolPrefix: ' xau ',
      type: 'SELL',
      result: 'WIN',
      strategy: '  Breakout  ',
      startAt: Timestamp.fromDate(new Date('2026-12-01T00:00:00')),
      endAt: Timestamp.fromDate(new Date('2026-12-31T23:59:59')),
      sortBy: 'profit',
      sortDirection: 'desc',
    };

    const result = await getTradingAccountTradesPage('user-1', 'account-1', filters, cursor);

    expect(firestoreMocks.where).toHaveBeenCalledWith('userId', '==', 'user-1');
    expect(firestoreMocks.where).toHaveBeenCalledWith('accountId', '==', 'account-1');
    expect(firestoreMocks.where).toHaveBeenCalledWith('symbol', '>=', 'XAU');
    expect(firestoreMocks.where).toHaveBeenCalledWith('symbol', '<=', `XAU${'\uf8ff'}`);
    expect(firestoreMocks.where).toHaveBeenCalledWith('type', '==', 'SELL');
    expect(firestoreMocks.where).toHaveBeenCalledWith('result', '==', 'WIN');
    expect(firestoreMocks.where).toHaveBeenCalledWith('strategy', '==', 'Breakout');
    expect(firestoreMocks.where).toHaveBeenCalledWith('openedAt', '>=', filters.startAt);
    expect(firestoreMocks.where).toHaveBeenCalledWith('openedAt', '<=', filters.endAt);
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(1, 'profit', 'desc');
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(2, 'openedAt', 'desc');
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(3, 'symbol', 'asc');
    expect(firestoreMocks.startAfter).toHaveBeenCalledWith(cursor);
    expect(firestoreMocks.limit).toHaveBeenCalledWith(TRADE_HISTORY_PAGE_SIZE + 1);
    expect(result.trades).toHaveLength(TRADE_HISTORY_PAGE_SIZE);
    expect(result.trades[0]?.id).toBe('trade-0');
    expect(result.nextCursor).toBe(docs[TRADE_HISTORY_PAGE_SIZE - 1]);
    expect(result.hasMore).toBe(true);
  });

  test('returns a final page without a cursor when there are no more trades', async () => {
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [{ id: 'trade-1', data: () => ({ symbol: 'EURUSD', imageUrls: [] }) }],
    });

    const result = await getTradingAccountTradesPage('user-1', 'account-1', {
      symbolPrefix: '',
      type: null,
      result: null,
      strategy: '',
      startAt: null,
      endAt: null,
      sortBy: 'openedAt',
      sortDirection: 'desc',
    });

    expect(result.trades).toHaveLength(1);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
    expect(firestoreMocks.orderBy).toHaveBeenNthCalledWith(1, 'openedAt', 'desc');
    expect(firestoreMocks.orderBy).toHaveBeenCalledTimes(1);
  });

  test('caches identical pages for 60 seconds and invalidates them after a trade mutation', async () => {
    vi.useFakeTimers();
    firestoreMocks.getDocs.mockResolvedValue({
      docs: [{ id: 'trade-1', data: () => ({ symbol: 'EURUSD', imageUrls: [] }) }],
    });
    const filters: TradeHistoryFilters = {
      symbolPrefix: '',
      type: null,
      result: null,
      strategy: '',
      startAt: null,
      endAt: null,
      sortBy: 'openedAt',
      sortDirection: 'desc',
    };

    try {
      const firstPage = await getTradingAccountTradesPage('user-1', 'account-1', filters);
      const cachedPage = await getTradingAccountTradesPage('user-1', 'account-1', filters);
      expect(firestoreMocks.getDocs).toHaveBeenCalledTimes(1);
      expect(cachedPage.trades).toEqual(firstPage.trades);

      await vi.advanceTimersByTimeAsync(60_001);
      await getTradingAccountTradesPage('user-1', 'account-1', filters);
      expect(firestoreMocks.getDocs).toHaveBeenCalledTimes(2);

      invalidateTradeHistoryCache('user-1');
      await getTradingAccountTradesPage('user-1', 'account-1', filters);
      expect(firestoreMocks.getDocs).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });
});
