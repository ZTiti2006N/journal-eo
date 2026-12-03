import type { TradeResult } from '@/types/trades/trade.types';

export function isValidTradeOutcomeProfit(result: TradeResult, profit: number): boolean {
  if (!Number.isFinite(profit)) {
    return false;
  }

  switch (result) {
    case 'OPEN':
    case 'BREAK_EVEN':
      return profit === 0;
    case 'WIN':
      return profit > 0;
    case 'LOSS':
      return profit < 0;
  }
}
