import { Timestamp } from 'firebase/firestore';
import { describe, expect, test } from 'vitest';

import { buildTradingMonthSummary, getCalendarMonthRange, getLocalDateKey } from '@/services/calendar/calendarService';
import type { TradeRecord } from '@/types/trades/trade.types';

function makeTrade(id: string, result: TradeRecord['result'], profit: number, closedAt: Date): TradeRecord {
  const timestamp = Timestamp.fromDate(closedAt);
  return {
    id,
    userId: 'calendar-test-user',
    accountId: 'account-1',
    symbol: 'EURUSD',
    type: 'BUY',
    entryPrice: 1,
    exitPrice: 1,
    stopLoss: null,
    takeProfit: null,
    lotSize: 1,
    profit,
    result,
    strategy: 'Breakout',
    note: '',
    imageUrls: [],
    openedAt: timestamp,
    closedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

describe('trading calendar calculations', () => {
  test('uses local month boundaries and local closing dates', () => {
    const range = getCalendarMonthRange(2026, 2);
    const localClose = new Date(2026, 2, 1, 23, 55);

    expect(range.start).toEqual(new Date(2026, 2, 1));
    expect(range.endExclusive).toEqual(new Date(2026, 3, 1));
    expect(getLocalDateKey(localClose)).toBe('2026-03-01');
  });

  test('summarizes multiple closed trades, excludes open trades, and counts positive and negative days', () => {
    const sameDay = new Date(2026, 2, 4, 22, 30);
    const trades = [
      makeTrade('win', 'WIN', 100, sameDay),
      makeTrade('loss-same-day', 'LOSS', -30, new Date(2026, 2, 4, 23, 5)),
      makeTrade('break-even', 'BREAK_EVEN', 0, sameDay),
      makeTrade('loss-next-day', 'LOSS', -25, new Date(2026, 2, 5, 9, 0)),
      makeTrade('open', 'OPEN', 10000, sameDay),
    ];

    const summary = buildTradingMonthSummary(trades, 2026, 2);

    expect(summary).toMatchObject({
      tradeCount: 4,
      netProfit: 45,
      wins: 1,
      losses: 2,
      breakEvens: 1,
      positiveDays: 1,
      negativeDays: 1,
    });
    expect(summary.winRate).toBeCloseTo(100 / 3);
    expect(summary.days['2026-03-04']).toMatchObject({
      tradeCount: 3,
      netProfit: 70,
      wins: 1,
      losses: 1,
      breakEvens: 1,
    });
    expect(summary.days['2026-03-04'].trades.map((trade) => trade.id)).toEqual(['win', 'loss-same-day', 'break-even']);
  });

  test('returns an empty month without inventing trading days', () => {
    const summary = buildTradingMonthSummary([], 2026, 2);

    expect(summary).toMatchObject({
      monthKey: '2026-03',
      tradeCount: 0,
      netProfit: 0,
      winRate: null,
      positiveDays: 0,
      negativeDays: 0,
    });
    expect(summary.days).toEqual({});
  });
});
