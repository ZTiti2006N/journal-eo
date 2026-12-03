import { Timestamp } from 'firebase/firestore';
import { describe, expect, test } from 'vitest';

import { computeTradeStatistics } from '@/services/statistics/statisticsService';
import type { TradeRecord } from '@/types/trades/trade.types';

function makeTrade(
  id: string,
  result: TradeRecord['result'],
  profit: number,
  closedAt: string,
  overrides: Partial<TradeRecord> = {},
): TradeRecord {
  const timestamp = Timestamp.fromDate(new Date(closedAt));
  return {
    id,
    userId: 'statistics-test-user',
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
    ...overrides,
  };
}

describe('trade statistics', () => {
  test('excludes open trades and computes realized metrics and peak-to-trough drawdown', () => {
    const trades = [
      makeTrade('win-2', 'WIN', 50, '2026-03-04T10:00:00'),
      makeTrade('open', 'OPEN', 0, '2026-03-05T10:00:00'),
      makeTrade('break-even', 'BREAK_EVEN', 0, '2026-03-03T10:00:00'),
      makeTrade('loss', 'LOSS', -50, '2026-03-02T10:00:00'),
      makeTrade('win-1', 'WIN', 100, '2026-03-01T10:00:00'),
    ];

    const result = computeTradeStatistics(1000, 'USD', trades);

    expect(result.metrics.tradeCount).toBe(4);
    expect(result.metrics.wins).toBe(2);
    expect(result.metrics.losses).toBe(1);
    expect(result.metrics.breakEvens).toBe(1);
    expect(result.metrics.winRate).toBeCloseTo(200 / 3);
    expect(result.metrics.grossProfit).toBe(150);
    expect(result.metrics.grossLoss).toBe(50);
    expect(result.metrics.netProfit).toBe(100);
    expect(result.metrics.profitFactor).toBe(3);
    expect(result.metrics.averageWin).toBe(75);
    expect(result.metrics.averageLoss).toBe(50);
    expect(result.metrics.averageRiskReward).toBe(1.5);
    expect(result.metrics.maximumDrawdown).toBe(50);
    expect(result.metrics.maximumDrawdownPercent).toBeCloseTo((50 / 1100) * 100);
    expect(result.equityCurve).toHaveLength(5);
    expect(result.dailyPerformance.map((point) => point.dateKey)).toEqual([
      '2026-03-01',
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
    ]);
  });

  test('uses profit signs for legacy outcomes and returns undefined ratios without losses', () => {
    const result = computeTradeStatistics(0, 'USD', [
      makeTrade('winner', 'WIN', 80, '2026-03-01T10:00:00'),
      makeTrade('winner-2', 'WIN', 20, '2026-03-02T10:00:00', { symbol: 'XAUUSD', strategy: '' }),
      makeTrade('tagged-break-even', 'BREAK_EVEN', 10, '2026-03-03T10:00:00'),
    ]);
    const empty = computeTradeStatistics(0, 'USD', []);

    expect(result.metrics.profitFactor).toBeNull();
    expect(result.metrics.averageRiskReward).toBeNull();
    expect(result.metrics.winRate).toBe(100);
    expect(result.metrics.wins).toBe(3);
    expect(result.metrics.breakEvens).toBe(0);
    expect(result.metrics.averageWin).toBeCloseTo(110 / 3);
    expect(result.strategyPerformance.find((group) => group.name === 'Sans stratégie')?.tradeCount).toBe(1);
    expect(result.symbolPerformance.find((group) => group.name === 'XAUUSD')?.netProfit).toBe(20);
    expect(empty.metrics.winRate).toBeNull();
    expect(empty.metrics.profitFactor).toBeNull();
    expect(empty.metrics.bestTrade).toBeNull();
    expect(empty.equityCurve).toHaveLength(0);
  });

  test('break-even trades interrupt win and loss streaks without counting as either', () => {
    const result = computeTradeStatistics(1000, 'USD', [
      makeTrade('win-1', 'WIN', 10, '2026-03-01T10:00:00'),
      makeTrade('win-2', 'WIN', 15, '2026-03-02T10:00:00'),
      makeTrade('be', 'BREAK_EVEN', 0, '2026-03-03T10:00:00'),
      makeTrade('loss-1', 'LOSS', -5, '2026-03-04T10:00:00'),
      makeTrade('loss-2', 'LOSS', -8, '2026-03-05T10:00:00'),
      makeTrade('loss-3', 'LOSS', -2, '2026-03-06T10:00:00'),
    ]);

    expect(result.metrics.streaks).toEqual({
      currentType: 'LOSS',
      currentCount: 3,
      longestWin: 2,
      longestLoss: 3,
    });
  });
});
