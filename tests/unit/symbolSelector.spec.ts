import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import SymbolSelector from '@/components/trades/SymbolSelector.vue';
import type { MarketSymbol } from '@/types/market/symbol.types';

const { fetchCatalog, searchSymbols } = vi.hoisted(() => ({
  fetchCatalog: vi.fn(),
  searchSymbols: vi.fn(),
}));

vi.mock('@/services/market/biquoteService', () => ({
  fetchBiQuoteCatalog: fetchCatalog,
  searchBiQuoteSymbols: searchSymbols,
}));

const symbols: MarketSymbol[] = [
  { name: 'XAUUSD', description: 'Gold vs US Dollar', category: 'Commodity' },
  { name: 'EURUSD', description: 'Euro vs US Dollar', category: 'Forex' },
  { name: 'BTCUSD', description: 'Bitcoin vs US Dollar', category: 'Crypto' },
];

const ionicStubs = {
  IonModal: {
    props: ['isOpen'],
    template: '<div v-if="isOpen" role="dialog"><slot /></div>',
  },
  IonButton: {
    inheritAttrs: false,
    props: ['disabled'],
    template: '<button v-bind="$attrs" type="button" :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
  },
  IonButtons: { template: '<div><slot /></div>' },
  IonContent: { template: '<div><slot /></div>' },
  IonHeader: { template: '<header><slot /></header>' },
  IonIcon: { template: '<span />' },
  IonSpinner: { template: '<span />' },
  IonTitle: { template: '<h2><slot /></h2>' },
  IonToolbar: { template: '<div><slot /></div>' },
};

const mountedWrappers: { unmount: () => void }[] = [];

function mountSelector(modelValue: string) {
  const wrapper = mount(SymbolSelector, {
    props: { modelValue },
    global: { stubs: ionicStubs },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

describe('trade symbol selector', () => {
  beforeEach(() => {
    fetchCatalog.mockReset().mockResolvedValue(symbols);
    searchSymbols.mockReset().mockImplementation(async (query: string) => {
      const normalizedQuery = query.toLocaleLowerCase();
      return symbols.filter(
        (symbol) =>
          symbol.name.toLocaleLowerCase().includes(normalizedQuery) ||
          symbol.description.toLocaleLowerCase().includes(normalizedQuery),
      );
    });
  });

  afterEach(() => {
    mountedWrappers.splice(0).forEach((wrapper) => wrapper.unmount());
    vi.useRealTimers();
  });

  test('loads BiQuote results and emits the selected ticker', async () => {
    const wrapper = mountSelector('');

    await wrapper.find('.symbol-trigger').trigger('click');
    await flushPromises();
    await wrapper.find('.picker-search input').setValue('xau');

    expect(wrapper.findAll('.symbol-option').map((option) => option.find('.symbol-main strong').text())).toEqual([
      'XAUUSD',
    ]);
    await wrapper.find('.symbol-option').trigger('click');

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['XAUUSD']);
  });

  test('debounces catalogue search and filters by category', async () => {
    vi.useFakeTimers();
    const wrapper = mountSelector('');

    await wrapper.find('.symbol-trigger').trigger('click');
    await flushPromises();
    expect(wrapper.findAll('.symbol-option')).toHaveLength(3);

    await wrapper.find('.picker-search input').setValue('Gold');
    await vi.advanceTimersByTimeAsync(299);
    expect(searchSymbols).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await flushPromises();
    expect(searchSymbols).toHaveBeenCalledWith('Gold', expect.any(AbortSignal));

    await wrapper.find('.picker-search input').setValue('');
    const cryptoFilter = wrapper.findAll('.category-filters button').find((button) => button.text() === 'Crypto');
    await cryptoFilter?.trigger('click');
    expect(wrapper.findAll('.symbol-option').map((option) => option.find('.symbol-main strong').text())).toEqual([
      'BTCUSD',
    ]);
  });

  test('normalizes and saves a manually entered broker symbol', async () => {
    const wrapper = mountSelector('');

    await wrapper.find('.symbol-trigger').trigger('click');
    await flushPromises();
    await wrapper.find('.picker-search input').setValue('my index');
    await wrapper.find('.other-symbol-option').trigger('click');
    const customInput = wrapper.find('.custom-symbol-input');
    await customInput.setValue(' eur usd .pro ');
    expect((customInput.element as HTMLInputElement).value).toBe('EURUSD.PRO');

    await wrapper.find('.use-custom-symbol').trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['EURUSD.PRO']);
  });

  test('preserves an existing custom symbol without replacing it from the catalogue', () => {
    const wrapper = mountSelector('CUSTOMFX');

    expect(wrapper.find('.symbol-trigger').text()).toContain('CUSTOMFX');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  test('shows a catalogue error while keeping manual entry available', async () => {
    fetchCatalog.mockRejectedValueOnce(new Error('biquote/network-error'));
    const wrapper = mountSelector('');

    await wrapper.find('.symbol-trigger').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toContain('Connexion à BiQuote impossible');
    expect(wrapper.find('.other-symbol-option').exists()).toBe(true);
  });
});
