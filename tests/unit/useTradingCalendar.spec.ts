import { flushPromises } from '@vue/test-utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { effectScope, nextTick, ref } from 'vue';

import { useTradingCalendar } from '@/composables/calendar/useTradingCalendar';

const { fetchTrades, fetchCurrency, buildSummary } = vi.hoisted(() => ({
  fetchTrades: vi.fn(),
  fetchCurrency: vi.fn(),
  buildSummary: vi.fn(),
}));

vi.mock('@/services/calendar/calendarService', () => ({
  buildTradingMonthSummary: buildSummary,
  fetchClosedTradesForCalendarMonth: fetchTrades,
  fetchTradingCalendarCurrency: fetchCurrency,
  getLocalDateKey: (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
}));

function emptySummary(year: number, month: number) {
  return {
    monthKey: `${year}-${String(month + 1).padStart(2, '0')}`,
    tradeCount: 0,
    netProfit: 0,
    wins: 0,
    losses: 0,
    breakEvens: 0,
    winRate: null,
    positiveDays: 0,
    negativeDays: 0,
    days: {},
  };
}

describe('useTradingCalendar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchTrades.mockResolvedValue([]);
    fetchCurrency.mockResolvedValue('USD');
    buildSummary.mockImplementation((_trades: unknown, year: number, month: number) => emptySummary(year, month));
  });

  test('loads only the visible month and reuses a cached month when navigating back', async () => {
    const scope = effectScope();
    const userId = ref<string | null>('user-1');
    const accountId = ref<string | null>('account-1');
    const today = new Date(2026, 11, 15);
    const calendar = scope.run(() => useTradingCalendar(userId, accountId, new Date(2026, 2, 31), today));
    if (!calendar) {
      throw new Error('Composable failed to initialize');
    }

    await flushPromises();
    expect(fetchTrades).toHaveBeenCalledTimes(1);
    expect(fetchTrades).toHaveBeenLastCalledWith('user-1', 'account-1', 2026, 2);

    calendar.previousMonth();
    await nextTick();
    await flushPromises();
    expect(fetchTrades).toHaveBeenCalledTimes(2);
    expect(fetchTrades).toHaveBeenLastCalledWith('user-1', 'account-1', 2026, 1);
    expect(calendar.selectedDate.value).toEqual(new Date(2026, 1, 28));

    calendar.nextMonth();
    await nextTick();
    await flushPromises();
    expect(fetchTrades).toHaveBeenCalledTimes(2);
    expect(calendar.displayedMonth.value).toEqual(new Date(2026, 2, 1));
    expect(calendar.selectedDate.value).toEqual(new Date(2026, 2, 28));

    scope.stop();
  });

  test('accepts a selected date only inside the displayed local month', async () => {
    const scope = effectScope();
    const userId = ref<string | null>('user-1');
    const accountId = ref<string | null>('account-1');
    const calendar = scope.run(() =>
      useTradingCalendar(userId, accountId, new Date(2026, 2, 15), new Date(2026, 11, 15)),
    );
    if (!calendar) {
      throw new Error('Composable failed to initialize');
    }

    await flushPromises();
    calendar.selectDate('2026-03-07');
    expect(calendar.selectedDate.value).toEqual(new Date(2026, 2, 7));
    calendar.selectDate('2026-04-07');
    expect(calendar.selectedDate.value).toEqual(new Date(2026, 2, 7));
    calendar.selectDate('2026-02-31');
    expect(calendar.selectedDate.value).toEqual(new Date(2026, 2, 7));
    scope.stop();
  });
});
