import { describe, expect, test } from 'vitest';

import { isValidTradeOutcomeProfit } from '@/services/trades/tradeValidation';

describe('trade result and profit validation', () => {
  test.each([
    ['WIN', 1, true],
    ['WIN', 0, false],
    ['WIN', -1, false],
    ['LOSS', -1, true],
    ['LOSS', 0, false],
    ['BREAK_EVEN', 0, true],
    ['BREAK_EVEN', 1, false],
    ['OPEN', 0, true],
    ['OPEN', 1, false],
  ] as const)('validates %s with profit %s', (result, profit, expected) => {
    expect(isValidTradeOutcomeProfit(result, profit)).toBe(expected);
  });

  test.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects non-finite profit %s',
    (profit) => {
      expect(isValidTradeOutcomeProfit('WIN', profit)).toBe(false);
    },
  );
});
