import type { TradeRecord } from '@/types/trades/trade.types';

export interface StatisticsMetric {
  label: string;
  value: number;
  tradeCount: number;
}

export interface StatisticsPoint extends StatisticsMetric {
  dateKey: string;
}

export interface EquityStatisticsPoint {
  dateKey: string;
  label: string;
  equity: number;
  tradeProfit: number;
  drawdown: number;
  drawdownPercent: number | null;
}

export interface PerformanceBreakdown {
  name: string;
  tradeCount: number;
  wins: number;
  losses: number;
  breakEvens: number;
  winRate: number | null;
  netProfit: number;
  grossProfit: number;
  grossLoss: number;
  profitFactor: number | null;
}

export interface TradeStreaks {
  currentType: 'WIN' | 'LOSS' | null;
  currentCount: number;
  longestWin: number;
  longestLoss: number;
}

export interface TradeStatisticsMetrics {
  tradeCount: number;
  wins: number;
  losses: number;
  breakEvens: number;
  winRate: number | null;
  profitFactor: number | null;
  averageWin: number | null;
  averageLoss: number | null;
  averageRiskReward: number | null;
  netProfit: number;
  grossProfit: number;
  grossLoss: number;
  bestTrade: TradeRecord | null;
  worstTrade: TradeRecord | null;
  maximumDrawdown: number;
  maximumDrawdownPercent: number | null;
  currentDrawdown: number;
  currentDrawdownPercent: number | null;
  streaks: TradeStreaks;
}

export interface TradeStatistics {
  currency: string;
  initialCapital: number;
  currentCapital: number;
  metrics: TradeStatisticsMetrics;
  equityCurve: EquityStatisticsPoint[];
  dailyPerformance: StatisticsPoint[];
  monthlyPerformance: StatisticsPoint[];
  strategyPerformance: PerformanceBreakdown[];
  symbolPerformance: PerformanceBreakdown[];
}
