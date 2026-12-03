import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type {
  CustomDateRange,
  DashboardMetrics,
  DashboardPeriod,
  DashboardTrade,
  EquityPoint,
} from '@/types/dashboard/dashboard.types';
import type { UserProfile } from '@/types/profile.types';
import type { TradeDocument } from '@/types/trade.types';

function toDate(value: unknown): Date | null {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}

export function getPeriodBounds(
  period: DashboardPeriod,
  customRange?: CustomDateRange,
  referenceDate: Date = new Date(),
): { start: Date | null; end: Date | null } {
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const endOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

  switch (period) {
    case 'today':
      return { start: startOfDay(referenceDate), end: endOfDay(referenceDate) };
    case 'week': {
      const day = referenceDate.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(referenceDate);
      monday.setDate(referenceDate.getDate() + diffToMonday);
      return { start: startOfDay(monday), end: endOfDay(referenceDate) };
    }
    case 'month':
      return {
        start: new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1, 0, 0, 0, 0),
        end: endOfDay(referenceDate),
      };
    case 'year':
      return {
        start: new Date(referenceDate.getFullYear(), 0, 1, 0, 0, 0, 0),
        end: endOfDay(referenceDate),
      };
    case 'custom': {
      const start = customRange?.startDate ? startOfDay(new Date(`${customRange.startDate}T00:00:00`)) : null;
      const end = customRange?.endDate ? endOfDay(new Date(`${customRange.endDate}T00:00:00`)) : null;
      return {
        start: start && !Number.isNaN(start.getTime()) ? start : null,
        end: end && !Number.isNaN(end.getTime()) ? end : null,
      };
    }
    case 'all':
    default:
      return { start: null, end: null };
  }
}

export function filterTradesByPeriod(
  trades: DashboardTrade[],
  period: DashboardPeriod,
  customRange?: CustomDateRange,
  referenceDate: Date = new Date(),
): DashboardTrade[] {
  if (period === 'all') {
    return trades;
  }

  const { start, end } = getPeriodBounds(period, customRange, referenceDate);
  return trades.filter((trade) => {
    const tradeDate = toDate(trade.closedAt) ?? toDate(trade.openedAt);
    if (!tradeDate) {
      return false;
    }
    if (start && tradeDate < start) {
      return false;
    }
    if (end && tradeDate > end) {
      return false;
    }
    return true;
  });
}

export function computeDashboardMetrics(
  initialCapital: number,
  currency: string,
  allTrades: DashboardTrade[],
  period: DashboardPeriod,
  customRange?: CustomDateRange,
  referenceDate: Date = new Date(),
): DashboardMetrics {
  if (!Number.isFinite(initialCapital)) {
    throw new Error('dashboard/invalid-initial-capital');
  }
  for (const trade of allTrades) {
    if (!['WIN', 'LOSS', 'BREAK_EVEN', 'OPEN'].includes(trade.result)) {
      throw new Error(`dashboard/invalid-trade-result:${trade.id}`);
    }
    if (trade.result !== 'OPEN' && !Number.isFinite(trade.profit)) {
      throw new Error(`dashboard/invalid-trade-profit:${trade.id}`);
    }
  }

  const allClosedTrades = allTrades.filter((trade) => trade.result !== 'OPEN');
  const allTimeNetProfit = allClosedTrades.reduce((sum, trade) => sum + trade.profit, 0);
  const currentCapital = initialCapital + allTimeNetProfit;

  const filteredTrades = filterTradesByPeriod(allTrades, period, customRange, referenceDate);
  const closedTrades = filteredTrades.filter((trade) => trade.result !== 'OPEN');

  let totalProfit = 0;
  let totalLoss = 0;
  let netProfit = 0;
  let winningTradesCount = 0;
  let losingTradesCount = 0;
  let breakEvenTradesCount = 0;

  for (const trade of closedTrades) {
    netProfit += trade.profit;
    if (trade.profit > 0) {
      totalProfit += trade.profit;
    } else if (trade.profit < 0) {
      totalLoss += Math.abs(trade.profit);
    }

    if (trade.profit > 0) {
      winningTradesCount += 1;
    } else if (trade.profit < 0) {
      losingTradesCount += 1;
    } else {
      breakEvenTradesCount += 1;
    }
  }

  const closedTradesCount = closedTrades.length;
  const decisiveTradesCount = winningTradesCount + losingTradesCount;
  const winRate = decisiveTradesCount > 0 ? (winningTradesCount / decisiveTradesCount) * 100 : 0;

  const chronologicalClosed = [...closedTrades].sort((a, b) => {
    const dateA = (toDate(a.closedAt) ?? toDate(a.openedAt))?.getTime() ?? 0;
    const dateB = (toDate(b.closedAt) ?? toDate(b.openedAt))?.getTime() ?? 0;
    return dateA - dateB;
  });

  const equityCurve: EquityPoint[] = [];
  if (chronologicalClosed.length > 0) {
    let runningEquity = initialCapital;
    equityCurve.push({
      label: 'Départ',
      equity: runningEquity,
      profit: 0,
    });

    for (const trade of chronologicalClosed) {
      runningEquity += trade.profit;
      const date = toDate(trade.closedAt) ?? toDate(trade.openedAt);
      const label = date
        ? date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
        : trade.symbol;
      equityCurve.push({
        label,
        equity: runningEquity,
        profit: trade.profit,
      });
    }
  }

  const recentTrades = [...filteredTrades]
    .sort((a, b) => {
      const dateA = toDate(a.openedAt)?.getTime() ?? 0;
      const dateB = toDate(b.openedAt)?.getTime() ?? 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  return {
    initialCapital,
    currentCapital,
    currency,
    totalProfit,
    totalLoss,
    netProfit,
    winRate,
    closedTradesCount,
    decisiveTradesCount,
    winningTradesCount,
    losingTradesCount,
    breakEvenTradesCount,
    recentTrades,
    equityCurve,
  };
}

export async function fetchUserDashboardData(uid: string): Promise<{
  initialCapital: number;
  currency: string;
  trades: DashboardTrade[];
}> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  const [userSnapshot, tradesSnapshot] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDocs(query(collection(db, 'users', uid, 'trades'), orderBy('openedAt', 'desc'))),
  ]);
  const profile = userSnapshot.exists() ? (userSnapshot.data() as Partial<UserProfile>) : null;
  const initialCapital = typeof profile?.initialCapital === 'number' ? profile.initialCapital : 0;
  const currency = typeof profile?.currency === 'string' && profile.currency ? profile.currency : 'USD';

  const trades: DashboardTrade[] = tradesSnapshot.docs.map((tradeDoc) => ({
    id: tradeDoc.id,
    ...(tradeDoc.data() as TradeDocument),
  }));

  return {
    initialCapital,
    currency,
    trades,
  };
}
