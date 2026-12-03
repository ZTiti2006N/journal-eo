import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { fetchBiQuoteCatalog, searchBiQuoteSymbols } from '@/services/market/biquoteService';
import type { MarketSymbol, SymbolCategory } from '@/types/market/symbol.types';

const SEARCH_DEBOUNCE_MS = 300;
const MAX_VISIBLE_SYMBOLS = 25;

export type SymbolCategoryFilter = SymbolCategory | 'All';

export interface UseSymbolsState {
  catalog: Ref<MarketSymbol[]>;
  searchQuery: Ref<string>;
  selectedCategory: Ref<SymbolCategoryFilter>;
  displayedSymbols: ComputedRef<MarketSymbol[]>;
  catalogLoading: Ref<boolean>;
  searchLoading: Ref<boolean>;
  catalogLoaded: Ref<boolean>;
  catalogError: Ref<string>;
  searchError: Ref<string>;
  errorMessage: ComputedRef<string>;
  loadCatalog: () => Promise<void>;
  setCategory: (category: SymbolCategoryFilter) => void;
  retry: () => Promise<void>;
}

function getBiQuoteErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  if (code === 'biquote/timeout') {
    return 'BiQuote ne répond pas pour le moment. Réessayez ou saisissez le symbole manuellement.';
  }
  if (code === 'biquote/network-error') {
    return 'Connexion à BiQuote impossible. Vérifiez votre réseau ou saisissez le symbole manuellement.';
  }
  if (code === 'biquote/rate-limited') {
    return 'La recherche BiQuote est temporairement limitée. Réessayez plus tard ou saisissez le symbole manuellement.';
  }
  if (code === 'biquote/unavailable') {
    return 'Le service BiQuote est temporairement indisponible. Vous pouvez saisir le symbole manuellement.';
  }
  if (code === 'biquote/invalid-response') {
    return 'BiQuote a renvoyé un catalogue invalide. Vous pouvez saisir le symbole manuellement.';
  }
  return 'Impossible de charger les symboles BiQuote. Vous pouvez saisir le symbole manuellement.';
}

export function useSymbols(): UseSymbolsState {
  const catalog = ref<MarketSymbol[]>([]);
  const searchQuery = ref('');
  const selectedCategory = ref<SymbolCategoryFilter>('All');
  const catalogLoading = ref(false);
  const searchLoading = ref(false);
  const catalogLoaded = ref(false);
  const catalogError = ref('');
  const searchError = ref('');
  const searchResults = ref<MarketSymbol[]>([]);

  let catalogRequest: Promise<void> | null = null;
  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  let searchController: AbortController | null = null;
  let searchVersion = 0;

  const errorMessage = computed(() => searchError.value || catalogError.value);
  const displayedSymbols = computed(() => {
    const query = searchQuery.value.trim().toLocaleLowerCase();
    const localMatches = query
      ? catalog.value.filter(
          (symbol) =>
            symbol.name.toLocaleLowerCase().includes(query) || symbol.description.toLocaleLowerCase().includes(query),
        )
      : catalog.value;
    const candidates = query ? [...searchResults.value, ...localMatches] : localMatches;
    const seen = new Set<string>();

    return candidates
      .filter((symbol) => {
        const key = symbol.name.toLocaleUpperCase();
        if (seen.has(key)) {
          return false;
        }
        seen.add(key);
        return selectedCategory.value === 'All' || symbol.category === selectedCategory.value;
      })
      .slice(0, MAX_VISIBLE_SYMBOLS);
  });
  async function loadCatalog(): Promise<void> {
    if (catalogLoaded.value) {
      return;
    }
    if (catalogRequest) {
      return catalogRequest;
    }

    catalogLoading.value = true;
    catalogError.value = '';
    const request = (async () => {
      try {
        catalog.value = await fetchBiQuoteCatalog();
        catalogLoaded.value = true;
      } catch (error) {
        catalogError.value = getBiQuoteErrorMessage(error);
      } finally {
        catalogLoading.value = false;
      }
    })();
    catalogRequest = request;
    try {
      await request;
    } finally {
      if (catalogRequest === request) {
        catalogRequest = null;
      }
    }
  }

  async function runSearch(query: string, version: number): Promise<void> {
    const controller = new AbortController();
    searchController = controller;
    try {
      const results = await searchBiQuoteSymbols(query, controller.signal);
      if (version === searchVersion) {
        searchResults.value = results;
      }
    } catch (error) {
      if (version === searchVersion && !controller.signal.aborted) {
        searchError.value = getBiQuoteErrorMessage(error);
      }
    } finally {
      if (version === searchVersion) {
        searchLoading.value = false;
        searchController = null;
      }
    }
  }

  function scheduleSearch(query: string, immediate = false): void {
    searchVersion += 1;
    const version = searchVersion;
    if (searchTimer) {
      clearTimeout(searchTimer);
      searchTimer = null;
    }
    searchController?.abort();
    searchController = null;
    searchResults.value = [];
    searchError.value = '';

    if (!query.trim()) {
      searchLoading.value = false;
      return;
    }

    searchLoading.value = true;
    const startSearch = () => {
      searchTimer = null;
      void runSearch(query.trim(), version);
    };
    if (immediate) {
      startSearch();
    } else {
      searchTimer = setTimeout(startSearch, SEARCH_DEBOUNCE_MS);
    }
  }

  function setCategory(category: SymbolCategoryFilter): void {
    selectedCategory.value = category;
  }

  async function retry(): Promise<void> {
    if (!catalogLoaded.value) {
      await loadCatalog();
    }
    if (searchQuery.value.trim()) {
      scheduleSearch(searchQuery.value, true);
    }
  }

  watch(searchQuery, (query) => scheduleSearch(query));

  onBeforeUnmount(() => {
    if (searchTimer) {
      clearTimeout(searchTimer);
    }
    searchController?.abort();
  });

  return {
    catalog,
    searchQuery,
    selectedCategory,
    displayedSymbols,
    catalogLoading,
    searchLoading,
    catalogLoaded,
    catalogError,
    searchError,
    errorMessage,
    loadCatalog,
    setCategory,
    retry,
  };
}
