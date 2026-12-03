import type { MarketSymbol, SymbolCategory } from '@/types/market/symbol.types';

const BIQUOTE_BASE_URL = 'https://biquote.io';
const REQUEST_TIMEOUT_MS = 8000;
const CATALOG_CACHE_TTL_MS = 15 * 60 * 1000;
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const DETAILS_CACHE_TTL_MS = 15 * 60 * 1000;
export const BIQUOTE_SEARCH_LIMIT = 25;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

let catalogCache: CacheEntry<MarketSymbol[]> | null = null;
let catalogRequest: Promise<MarketSymbol[]> | null = null;
const searchCache = new Map<string, CacheEntry<MarketSymbol[]>>();
const detailsCache = new Map<string, CacheEntry<MarketSymbol>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function parseCategory(value: unknown): SymbolCategory | null {
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = value.trim().toLocaleLowerCase();
  switch (normalized) {
    case 'forex':
      return 'Forex';
    case 'commodity':
      return 'Commodity';
    case 'crypto':
      return 'Crypto';
    case 'index':
      return 'Index';
    case 'stock':
      return 'Stock';
    default:
      return null;
  }
}

function parseSymbol(value: unknown): MarketSymbol | null {
  if (!isRecord(value)) {
    return null;
  }

  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const description = typeof value.description === 'string' ? value.description.trim() : '';
  const category = parseCategory(value.type);
  if (!name || !description || !category) {
    return null;
  }

  return {
    name,
    description,
    category,
    ...(typeof value.exchange === 'string' ? { exchange: value.exchange } : {}),
    ...(typeof value.source === 'string' ? { source: value.source } : {}),
  };
}

function parseSymbolList(value: unknown): MarketSymbol[] {
  if (!Array.isArray(value)) {
    throw new Error('biquote/invalid-response');
  }

  const symbols = value.map(parseSymbol).filter((symbol): symbol is MarketSymbol => symbol !== null);
  if (value.length > 0 && symbols.length === 0) {
    throw new Error('biquote/invalid-response');
  }

  const uniqueSymbols = new Map<string, MarketSymbol>();
  for (const symbol of symbols) {
    const key = symbol.name.toLocaleUpperCase();
    if (!uniqueSymbols.has(key)) {
      uniqueSymbols.set(key, symbol);
    }
  }
  return [...uniqueSymbols.values()];
}

async function requestJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const abortRequest = () => controller.abort();

  if (signal?.aborted) {
    controller.abort();
  } else {
    signal?.addEventListener('abort', abortRequest, { once: true });
  }

  try {
    let response: Response;
    try {
      response = await fetch(`${BIQUOTE_BASE_URL}${path}`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch {
      if (signal?.aborted) {
        throw new DOMException('BiQuote request aborted', 'AbortError');
      }
      if (timedOut) {
        throw new Error('biquote/timeout');
      }
      throw new Error('biquote/network-error');
    }

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('biquote/rate-limited');
      }
      if (response.status === 503 || response.status >= 500) {
        throw new Error('biquote/unavailable');
      }
      throw new Error(`biquote/http-${response.status}`);
    }

    try {
      return await response.json();
    } catch {
      if (timedOut) {
        throw new Error('biquote/timeout');
      }
      throw new Error('biquote/invalid-response');
    }
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortRequest);
  }
}

function cacheSymbols(
  cache: Map<string, CacheEntry<MarketSymbol[]>>,
  key: string,
  value: MarketSymbol[],
  ttl: number,
): void {
  cache.set(key, { value, expiresAt: Date.now() + ttl });
  if (cache.size > 100) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) {
      cache.delete(oldestKey);
    }
  }
}

function getCachedSymbols(cache: Map<string, CacheEntry<MarketSymbol[]>>, key: string): MarketSymbol[] | null {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  cache.delete(key);
  cache.set(key, entry);
  return [...entry.value];
}

export async function fetchBiQuoteCatalog(): Promise<MarketSymbol[]> {
  if (catalogCache && catalogCache.expiresAt > Date.now()) {
    return [...catalogCache.value];
  }
  if (catalogRequest) {
    return [...(await catalogRequest)];
  }

  const url = new URL('/api/symbols', BIQUOTE_BASE_URL);
  url.searchParams.set('quotedWithinDays', '7');
  const request = requestJson(`${url.pathname}${url.search}`).then(parseSymbolList);
  catalogRequest = request;

  try {
    const symbols = await request;
    catalogCache = { value: symbols, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS };
    return [...symbols];
  } finally {
    if (catalogRequest === request) {
      catalogRequest = null;
    }
  }
}

export async function searchBiQuoteSymbols(
  query: string,
  signal?: AbortSignal,
  limit = BIQUOTE_SEARCH_LIMIT,
): Promise<MarketSymbol[]> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }

  const resultLimit = Math.min(BIQUOTE_SEARCH_LIMIT, Math.max(1, Math.trunc(limit)));
  const cacheKey = `${normalizedQuery.toLocaleLowerCase()}:${resultLimit}`;
  const cached = getCachedSymbols(searchCache, cacheKey);
  if (cached) {
    return cached;
  }

  const url = new URL('/api/symbols/search', BIQUOTE_BASE_URL);
  url.searchParams.set('q', normalizedQuery);
  url.searchParams.set('limit', String(resultLimit));
  const symbols = parseSymbolList(await requestJson(`${url.pathname}${url.search}`, signal));
  if (!signal?.aborted) {
    cacheSymbols(searchCache, cacheKey, symbols, SEARCH_CACHE_TTL_MS);
  }
  return [...symbols];
}

export async function fetchBiQuoteSymbolDetails(name: string): Promise<MarketSymbol> {
  const normalizedName = name.trim();
  if (!normalizedName) {
    throw new Error('biquote/invalid-symbol-name');
  }

  const cacheKey = normalizedName.toLocaleUpperCase();
  const cached = detailsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }
  if (cached) {
    detailsCache.delete(cacheKey);
  }

  const detail = parseSymbol(await requestJson(`/api/symbols/${encodeURIComponent(normalizedName)}`));
  if (!detail) {
    throw new Error('biquote/invalid-response');
  }

  detailsCache.set(cacheKey, { value: detail, expiresAt: Date.now() + DETAILS_CACHE_TTL_MS });
  if (detailsCache.size > 100) {
    const oldestKey = detailsCache.keys().next().value;
    if (oldestKey) {
      detailsCache.delete(oldestKey);
    }
  }
  return detail;
}
