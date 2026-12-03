import { mount } from '@vue/test-utils';
import { Timestamp } from 'firebase/firestore';
import { describe, expect, test, vi } from 'vitest';

import SymbolSelector from '@/components/trades/SymbolSelector.vue';
import TradeForm from '@/components/trades/TradeForm.vue';
import TradeTypeSelector from '@/components/trades/TradeTypeSelector.vue';
import { estimateTradeProfit } from '@/services/trades/tradeService';
import type { TradeRecord } from '@/types/trades/trade.types';

vi.mock('@/infrastructure/firebase/firestore', () => ({
  db: null,
}));

describe('Trades module', () => {
  test('estimateTradeProfit uses symbol-specific contract sizes', () => {
    expect(
      estimateTradeProfit({
        symbol: 'EURUSD',
        type: 'BUY',
        entryPrice: 1.1,
        exitPrice: 1.105,
        lotSize: 0.1,
      }),
    ).toBe(50);

    expect(
      estimateTradeProfit({
        symbol: 'XAUUSD',
        type: 'SELL',
        entryPrice: 2650,
        exitPrice: 2645,
        lotSize: 0.1,
      }),
    ).toBe(50);

    expect(
      estimateTradeProfit({
        symbol: 'UNKNOWN',
        type: 'BUY',
        entryPrice: 10,
        exitPrice: 12,
        lotSize: 1,
      }),
    ).toBeNull();
  });

  test('TradeTypeSelector emits BUY and SELL', async () => {
    const wrapper = mount(TradeTypeSelector, {
      props: { modelValue: 'BUY' },
    });

    await wrapper.find('.type-btn.sell').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['SELL']);
  });

  test('TradeForm validates required fields and emits normalized TradeInput', async () => {
    const wrapper = mount(TradeForm);

    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Veuillez saisir un symbole');

    await wrapper.findComponent(SymbolSelector).vm.$emit('update:modelValue', 'xauusd');
    const numberInputs = wrapper.findAll('input[type="number"]');
    await numberInputs[0].setValue('2650');
    await numberInputs[1].setValue('0.1');

    await wrapper.find('form').trigger('submit');
    const emitted = wrapper.emitted('submit');
    expect(emitted).toBeTruthy();
    expect(emitted?.[0]?.[0]).toMatchObject({
      symbol: 'XAUUSD',
      type: 'BUY',
      entryPrice: 2650,
      lotSize: 0.1,
      profit: 0,
      result: 'OPEN',
    });
  });

  test('TradeForm preserves existing image URLs and aligned Cloudinary IDs when editing', async () => {
    const timestamp = Timestamp.fromDate(new Date('2026-01-01T10:00:00'));
    const trade: TradeRecord = {
      id: 'trade-1',
      userId: 'user-1',
      accountId: 'account-1',
      symbol: 'CUSTOMFX',
      type: 'BUY',
      entryPrice: 1.1,
      exitPrice: null,
      stopLoss: null,
      takeProfit: null,
      lotSize: 0.1,
      profit: 0,
      result: 'OPEN',
      strategy: '',
      note: '',
      imageUrls: ['https://res.cloudinary.com/qogu1gsv/image/upload/v1/trades/chart.png'],
      imagePublicIds: ['trades/chart'],
      openedAt: timestamp,
      closedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const wrapper = mount(TradeForm, { props: { initialTrade: trade } });

    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('submit')?.[0]?.[0]).toMatchObject({
      symbol: 'CUSTOMFX',
      imageUrls: trade.imageUrls,
      imagePublicIds: trade.imagePublicIds,
    });
  });
});
