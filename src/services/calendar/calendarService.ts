import { collection, getDocs, orderBy, query, Timestamp, where } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import { summarizeRealizedTrades } from '@/services/statistics/statisticsService';
import { getTradingAccount } from '@/services/tradingAccountService';
import type { CalendarMonthRange, TradingDaySummary, TradingMonthSummary } from '@/types/calendar/calendar.types';
import type { TradeRecord } from '@/types/trades/trade.types';

function requireDb() {
  if (!db) {
    throw new Error('firebase/not-configured');
  }
  return db;
}

export function getCalendarMonthRange(year: number, month: number): CalendarMonthRange {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) {
    throw new Error('calendar/invalid-month');
  }

  return {
    start: new Date(year, month, 1),
    endExclusive: new Date(year, month + 1, 1),
  };
}

export function getLocalDateKey(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    throw new Error('calendar/invalid-date');
  }

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getTradeClosingDate(trade: TradeRecord): Date {
  const value = trade.closedAt;
  const date = value instanceof Date ? value : value && typeof value.toDate === 'function' ? value.toDate() : null;
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error(`calendar/invalid-closing-date:${trade.id}`);
  }
  return date;
}

export function buildTradingMonthSummary(
  sourceTrades: TradeRecord[],
  year: number,
  month: number,
): TradingMonthSummary {
  const { start, endExclusive } = getCalendarMonthRange(year, month);
  const realizedSummary = summarizeRealizedTrades(sourceTrades);
  const groupedTrades = new Map<string, TradeRecord[]>();

  for (const trade of realizedSummary.trades) {
    const closedAt = getTradeClosingDate(trade);
    if (closedAt < start || closedAt >= endExclusive) {
      throw new Error(`calendar/trade-outside-month:${trade.id}`);
    }

    const dateKey = getLocalDateKey(closedAt);
    const trades = groupedTrades.get(dateKey);
    if (trades) {
      trades.push(trade);
    } else {
      groupedTrades.set(dateKey, [trade]);
    }
  }

  const days: Record<string, TradingDaySummary> = {};
  for (const [dateKey, trades] of groupedTrades) {
    const summary = summarizeRealizedTrades(trades);
    days[dateKey] = {
      dateKey,
      tradeCount: summary.trades.length,
      netProfit: summary.netProfit,
      wins: summary.wins.length,
      losses: summary.losses.length,
      breakEvens: summary.breakEvens.length,
      winRate: summary.winRate,
      trades,
    };
  }

  const daySummaries = Object.values(days);
  return {
    monthKey: `${year}-${String(month + 1).padStart(2, '0')}`,
    tradeCount: realizedSummary.trades.length,
    netProfit: realizedSummary.netProfit,
    wins: realizedSummary.wins.length,
    losses: realizedSummary.losses.length,
    breakEvens: realizedSummary.breakEvens.length,
    winRate: realizedSummary.winRate,
    positiveDays: daySummaries.filter((day) => day.netProfit > 0).length,
    negativeDays: daySummaries.filter((day) => day.netProfit < 0).length,
    days,
  };
}

export async function fetchTradingCalendarCurrency(uid: string, accountId: string): Promise<string> {
  const account = await getTradingAccount(uid, accountId);
  if (!account) {
    throw new Error('trading-accounts/not-found');
  }
  const currency = account.currency;

  try {
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(0);
  } catch {
    throw new Error('calendar/invalid-currency');
  }

  return currency;
}

export async function fetchClosedTradesForCalendarMonth(
  uid: string,
  accountId: string,
  year: number,
  month: number,
): Promise<TradeRecord[]> {
  const firestore = requireDb();
  const { start, endExclusive } = getCalendarMonthRange(year, month);
  const tradesQuery = query(
    collection(firestore, 'trades'),
    where('userId', '==', uid),
    where('accountId', '==', accountId),
    where('closedAt', '>=', Timestamp.fromDate(start)),
    where('closedAt', '<', Timestamp.fromDate(endExclusive)),
    orderBy('closedAt', 'asc'),
  );
  const snapshot = await getDocs(tradesQuery);
  return snapshot.docs.map((tradeDocument) => ({ ...tradeDocument.data(), id: tradeDocument.id }) as TradeRecord);
}
