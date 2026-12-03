import type { TradeDocument } from '@/types/trade.types';

export type DashboardPeriod = 'today' | 'week' | 'month' | 'year' | 'all' | 'custom';

export interface CustomDateRange {
  startDate: string;
  endDate: string;
}

export interface DashboardTrade extends TradeDocument {
  id: string;
}

export interface EquityPoint {
  label: string;
  equity: number;
  profit: number;
}

export interface DashboardMetrics {
  initialCapital: number;
  currentCapital: number;
  currency: string;
  totalProfit: number;
  totalLoss: number;
  netProfit: number;
  winRate: number;
  closedTradesCount: number;
  decisiveTradesCount: number;
  winningTradesCount: number;
  losingTradesCount: number;
  breakEvenTradesCount: number;
  recentTrades: DashboardTrade[];
  equityCurve: EquityPoint[];
}
