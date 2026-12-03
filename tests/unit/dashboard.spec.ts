import { mount } from '@vue/test-utils';
import type { Timestamp } from 'firebase/firestore';
import { describe, expect, test, vi } from 'vitest';

import PeriodSelector from '@/components/dashboard/PeriodSelector.vue';
import { computeDashboardMetrics, filterTradesByPeriod } from '@/services/dashboard/dashboardService';
import type { DashboardTrade } from '@/types/dashboard/dashboard.types';

vi.mock('@/infrastructure/firebase/firestore', () => ({
  db: null,
}));

function makeTimestamp(isoDate: string): Timestamp {
  const date = new Date(isoDate);
  return {
    toDate: () => date,
  } as unknown as Timestamp;
}

function makeTrade(overrides: Partial<DashboardTrade> & { id: string }): DashboardTrade {
  return {
    symbol: 'EURUSD',
    type: 'BUY',
    entryPrice: 1.1,
    exitPrice: 1.11,
    stopLoss: 1.09,
    takeProfit: 1.12,
    lotSize: 0.1,
    profit: 100,
    result: 'WIN',
    strategy: 'Breakout',
    note: '',
    imageUrls: [],
    openedAt: makeTimestamp('2026-12-03T08:00:00Z'),
    closedAt: makeTimestamp('2026-12-03T10:00:00Z'),
    createdAt: makeTimestamp('2026-12-03T08:00:00Z'),
    updatedAt: makeTimestamp('2026-12-03T10:00:00Z'),
    ...overrides,
  };
}

describe('Dashboard service & components', () => {
  test('computeDashboardMetrics excludes OPEN trades and calculates all KPIs accurately', () => {
    const trades: DashboardTrade[] = [
      makeTrade({ id: 't1', profit: 150, result: 'WIN', closedAt: makeTimestamp('2026-12-01T10:00:00Z') }),
      makeTrade({ id: 't2', profit: -50, result: 'LOSS', closedAt: makeTimestamp('2026-12-02T10:00:00Z') }),
      makeTrade({ id: 't3', profit: 0, result: 'BREAK_EVEN', closedAt: makeTimestamp('2026-12-03T10:00:00Z') }),
      makeTrade({ id: 't4', profit: 999, result: 'OPEN', closedAt: null, exitPrice: null }),
    ];

    const metrics = computeDashboardMetrics(1000, 'USD', trades, 'all');

    expect(metrics.initialCapital).toBe(1000);
    expect(metrics.currentCapital).toBe(1100);
    expect(metrics.totalProfit).toBe(150);
    expect(metrics.totalLoss).toBe(50);
    expect(metrics.netProfit).toBe(100);
    expect(metrics.closedTradesCount).toBe(3);
    expect(metrics.winningTradesCount).toBe(1);
    expect(metrics.losingTradesCount).toBe(1);
    expect(metrics.breakEvenTradesCount).toBe(1);
    expect(metrics.winRate).toBeCloseTo((1 / 3) * 100, 5);
    expect(metrics.equityCurve.map((point) => point.equity)).toEqual([1000, 1150, 1100, 1100]);
  });

  test('filterTradesByPeriod filters today and custom date ranges', () => {
    const refDate = new Date('2026-12-03T12:00:00');
    const trades: DashboardTrade[] = [
      makeTrade({ id: 'today', openedAt: makeTimestamp('2026-12-03T09:00:00'), closedAt: makeTimestamp('2026-12-03T10:00:00') }),
      makeTrade({ id: 'older', openedAt: makeTimestamp('2026-11-15T09:00:00'), closedAt: makeTimestamp('2026-11-15T10:00:00') }),
    ];

    expect(filterTradesByPeriod(trades, 'today', undefined, refDate).map((t) => t.id)).toEqual(['today']);
    expect(
      filterTradesByPeriod(trades, 'custom', { startDate: '2026-11-01', endDate: '2026-11-30' }, refDate).map(
        (t) => t.id,
      ),
    ).toEqual(['older']);
  });

  test('PeriodSelector emits period changes', async () => {
    const wrapper = mount(PeriodSelector, {
      props: {
        modelValue: 'all',
        customRange: { startDate: '', endDate: '' },
      },
    });

    const buttons = wrapper.findAll('button[role="tab"]');
    await buttons[0].trigger('click');

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['today']);
  });
});
