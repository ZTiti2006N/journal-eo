import type { TradeRecord } from '@/types/trades/trade.types';

export interface TradingDaySummary {
  dateKey: string;
  tradeCount: number;
  netProfit: number;
  wins: number;
  losses: number;
  breakEvens: number;
  winRate: number | null;
  trades: TradeRecord[];
}

export interface TradingMonthSummary {
  monthKey: string;
  tradeCount: number;
  netProfit: number;
  wins: number;
  losses: number;
  breakEvens: number;
  winRate: number | null;
  positiveDays: number;
  negativeDays: number;
  days: Record<string, TradingDaySummary>;
}

export interface CalendarMonthRange {
  start: Date;
  endExclusive: Date;
}

export interface CalendarDayCell {
  dateKey: string | null;
  dayNumber: number | null;
  summary: TradingDaySummary | null;
}
