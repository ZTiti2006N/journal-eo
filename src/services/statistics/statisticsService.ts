import { doc, getDoc } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import { getUserTrades } from '@/services/trades/tradeService';
import type { UserProfile } from '@/types/profile.types';
import type {
  EquityStatisticsPoint,
  PerformanceBreakdown,
  StatisticsPoint,
  TradeStatistics,
  TradeStatisticsMetrics,
  TradeStreaks,
} from '@/types/statistics.types';
import type { TradeRecord } from '@/types/trades/trade.types';

interface DatedTrade {
  trade: TradeRecord;
  date: Date;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    const date = value.toDate();
    return date instanceof Date && !Number.isNaN(date.getTime()) ? date : null;
  }
  return null;
}

function getTradeDate(trade: TradeRecord): Date {
  const date = toDate(trade.closedAt) ?? toDate(trade.openedAt);
  if (!date) {
    throw new Error(`statistics/invalid-trade-date:${trade.id}`);
  }
  return date;
}

function getDateKey(date: Date, includeDay = true): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  if (!includeDay) {
    return `${year}-${month}`;
  }
  return `${year}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

function formatDay(date: Date): string {
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function formatMonth(date: Date): string {
  return date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
}

function classifyTrade(trade: TradeRecord): 'WIN' | 'LOSS' | null {
  if (trade.profit === 0) {
    return null;
  }
  if (trade.profit > 0) {
    return 'WIN';
  }
  if (trade.profit < 0) {
    return 'LOSS';
  }
  return null;
}

function sumProfit(trades: TradeRecord[]): number {
  return trades.reduce((sum, trade) => sum + trade.profit, 0);
}

export interface RealizedTradeSummary {
  trades: TradeRecord[];
  wins: TradeRecord[];
  losses: TradeRecord[];
  breakEvens: TradeRecord[];
  netProfit: number;
  winRate: number | null;
}

export function summarizeRealizedTrades(sourceTrades: TradeRecord[]): RealizedTradeSummary {
  const trades = sourceTrades.filter((trade) => trade.result !== 'OPEN');
  for (const trade of trades) {
    if (!['WIN', 'LOSS', 'BREAK_EVEN'].includes(trade.result)) {
      throw new Error(`statistics/invalid-trade-result:${trade.id}`);
    }
    if (!Number.isFinite(trade.profit)) {
      throw new Error(`statistics/invalid-trade-profit:${trade.id}`);
    }
  }

  const wins = trades.filter((trade) => classifyTrade(trade) === 'WIN');
  const losses = trades.filter((trade) => classifyTrade(trade) === 'LOSS');
  const breakEvens = trades.filter((trade) => classifyTrade(trade) === null);
  const decisiveTradeCount = wins.length + losses.length;

  return {
    trades,
    wins,
    losses,
    breakEvens,
    netProfit: sumProfit(trades),
    winRate: decisiveTradeCount ? (wins.length / decisiveTradeCount) * 100 : null,
  };
}

function getStreaks(trades: DatedTrade[]): TradeStreaks {
  let currentType: TradeStreaks['currentType'] = null;
  let currentCount = 0;
  let longestWin = 0;
  let longestLoss = 0;

  for (const { trade } of trades) {
    const outcome = classifyTrade(trade);
    if (!outcome) {
      currentType = null;
      currentCount = 0;
      continue;
    }

    if (outcome === currentType) {
      currentCount += 1;
    } else {
      currentType = outcome;
      currentCount = 1;
    }

    if (outcome === 'WIN') {
      longestWin = Math.max(longestWin, currentCount);
    } else {
      longestLoss = Math.max(longestLoss, currentCount);
    }
  }

  return { currentType, currentCount, longestWin, longestLoss };
}

function createBreakdown(name: string, trades: TradeRecord[]): PerformanceBreakdown {
  const wins = trades.filter((trade) => classifyTrade(trade) === 'WIN');
  const losses = trades.filter((trade) => classifyTrade(trade) === 'LOSS');
  const grossProfit = trades.reduce((sum, trade) => sum + Math.max(trade.profit, 0), 0);
  const grossLoss = trades.reduce((sum, trade) => sum + Math.abs(Math.min(trade.profit, 0)), 0);
  const decisiveTrades = wins.length + losses.length;

  return {
    name,
    tradeCount: trades.length,
    wins: wins.length,
    losses: losses.length,
    breakEvens: trades.length - decisiveTrades,
    winRate: decisiveTrades ? (wins.length / decisiveTrades) * 100 : null,
    netProfit: sumProfit(trades),
    grossProfit,
    grossLoss,
    profitFactor: grossLoss ? grossProfit / grossLoss : null,
  };
}

function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }
  return groups;
}

export function computeTradeStatistics(
  initialCapital: number,
  currency: string,
  sourceTrades: TradeRecord[],
): TradeStatistics {
  const realizedSummary = summarizeRealizedTrades(sourceTrades);
  const closedTrades = realizedSummary.trades;

  const datedTrades = closedTrades
    .map((trade) => ({ trade, date: getTradeDate(trade) }))
    .sort((left, right) => left.date.getTime() - right.date.getTime());
  const realizedTrades = datedTrades.map(({ trade }) => trade);
  const wins = realizedSummary.wins;
  const losses = realizedSummary.losses;
  const grossProfit = realizedTrades.reduce((sum, trade) => sum + Math.max(trade.profit, 0), 0);
  const grossLoss = realizedTrades.reduce((sum, trade) => sum + Math.abs(Math.min(trade.profit, 0)), 0);
  const averageWin = wins.length ? sumProfit(wins) / wins.length : null;
  const averageLoss = losses.length ? Math.abs(sumProfit(losses)) / losses.length : null;

  let runningEquity = initialCapital;
  let peakEquity = initialCapital;
  let maximumDrawdown = 0;
  let maximumDrawdownPercent: number | null = null;
  let currentDrawdown = 0;
  let currentDrawdownPercent: number | null = null;
  const equityCurve: EquityStatisticsPoint[] = [];

  if (datedTrades.length) {
    equityCurve.push({
      dateKey: '',
      label: 'Capital initial',
      equity: initialCapital,
      tradeProfit: 0,
      drawdown: 0,
      drawdownPercent: 0,
    });
  }

  const dailyGroups = new Map<string, { date: Date; trades: TradeRecord[] }>();
  const monthlyGroups = new Map<string, { date: Date; trades: TradeRecord[] }>();

  for (const { trade, date } of datedTrades) {
    const dateKey = getDateKey(date);
    const dailyGroup = dailyGroups.get(dateKey);
    if (dailyGroup) {
      dailyGroup.trades.push(trade);
    } else {
      dailyGroups.set(dateKey, { date, trades: [trade] });
    }

    const monthKey = getDateKey(date, false);
    const monthlyGroup = monthlyGroups.get(monthKey);
    if (monthlyGroup) {
      monthlyGroup.trades.push(trade);
    } else {
      monthlyGroups.set(monthKey, { date, trades: [trade] });
    }

    runningEquity += trade.profit;
    peakEquity = Math.max(peakEquity, runningEquity);
    currentDrawdown = Math.max(0, peakEquity - runningEquity);
    currentDrawdownPercent = peakEquity > 0 ? (currentDrawdown / peakEquity) * 100 : null;
    if (currentDrawdown > maximumDrawdown) {
      maximumDrawdown = currentDrawdown;
    }
    if (
      currentDrawdownPercent !== null &&
      (maximumDrawdownPercent === null || currentDrawdownPercent > maximumDrawdownPercent)
    ) {
      maximumDrawdownPercent = currentDrawdownPercent;
    }

    equityCurve.push({
      dateKey,
      label: formatDay(date),
      equity: runningEquity,
      tradeProfit: trade.profit,
      drawdown: currentDrawdown,
      drawdownPercent: currentDrawdownPercent,
    });
  }

  const dailyPerformance: StatisticsPoint[] = [...dailyGroups.entries()]
    .map(([dateKey, group]) => ({
      dateKey,
      label: formatDay(group.date),
      value: sumProfit(group.trades),
      tradeCount: group.trades.length,
    }))
    .sort((left, right) => left.dateKey.localeCompare(right.dateKey));

  const monthlyPerformance: StatisticsPoint[] = [...monthlyGroups.entries()]
    .map(([dateKey, group]) => ({
      dateKey,
      label: formatMonth(group.date),
      value: sumProfit(group.trades),
      tradeCount: group.trades.length,
    }))
    .sort((left, right) => left.dateKey.localeCompare(right.dateKey));

  const groupPerformance = (keyOf: (trade: TradeRecord) => string) =>
    [...groupBy(realizedTrades, keyOf).entries()]
      .map(([name, trades]) => createBreakdown(name, trades))
      .sort((left, right) => right.netProfit - left.netProfit);

  const metrics: TradeStatisticsMetrics = {
    tradeCount: realizedTrades.length,
    wins: wins.length,
    losses: losses.length,
    breakEvens: realizedSummary.breakEvens.length,
    winRate: realizedSummary.winRate,
    profitFactor: grossLoss ? grossProfit / grossLoss : null,
    averageWin,
    averageLoss,
    averageRiskReward: averageWin !== null && averageLoss ? averageWin / averageLoss : null,
    netProfit: realizedSummary.netProfit,
    grossProfit,
    grossLoss,
    bestTrade: realizedTrades.length
      ? realizedTrades.reduce((best, trade) => (trade.profit > best.profit ? trade : best))
      : null,
    worstTrade: realizedTrades.length
      ? realizedTrades.reduce((worst, trade) => (trade.profit < worst.profit ? trade : worst))
      : null,
    maximumDrawdown,
    maximumDrawdownPercent,
    currentDrawdown,
    currentDrawdownPercent,
    streaks: getStreaks(datedTrades),
  };

  return {
    currency,
    initialCapital,
    currentCapital: initialCapital + metrics.netProfit,
    metrics,
    equityCurve,
    dailyPerformance,
    monthlyPerformance,
    strategyPerformance: groupPerformance((trade) => trade.strategy.trim() || 'Sans stratégie'),
    symbolPerformance: groupPerformance((trade) => trade.symbol.trim().toUpperCase()),
  };
}

export async function fetchUserTradeStatistics(uid: string): Promise<TradeStatistics> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  const [trades, profileSnapshot] = await Promise.all([getUserTrades(uid), getDoc(doc(db, 'users', uid))]);
  const profile = profileSnapshot.exists() ? (profileSnapshot.data() as Partial<UserProfile>) : null;
  const initialCapital =
    typeof profile?.initialCapital === 'number' && Number.isFinite(profile.initialCapital) ? profile.initialCapital : 0;
  const currency = typeof profile?.currency === 'string' && profile.currency ? profile.currency : 'USD';

  try {
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(0);
  } catch {
    throw new Error('statistics/invalid-currency');
  }

  return computeTradeStatistics(initialCapital, currency, trades);
}
