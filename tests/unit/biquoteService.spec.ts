import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const fetchMock = vi.fn();

function apiResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(payload),
  } as unknown as Response;
}

function symbol(name: string, description: string, type: string): Record<string, unknown> {
  return { name, description, type, exchange: 'TEST', source: 'BiQuote' };
}

async function loadService() {
  vi.resetModules();
  return import('@/services/market/biquoteService');
}

describe('BiQuote symbol service', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test('loads and validates the recent-quote catalogue without filtering closed markets', async () => {
    fetchMock.mockResolvedValue(
      apiResponse([symbol('XAUUSD', 'Gold vs US Dollar', 'Commodity'), symbol('EURUSD', 'Euro vs US Dollar', 'Forex')]),
    );
    const service = await loadService();

    const symbols = await service.fetchBiQuoteCatalog();

    expect(symbols).toMatchObject([
      { name: 'XAUUSD', description: 'Gold vs US Dollar', category: 'Commodity' },
      { name: 'EURUSD', description: 'Euro vs US Dollar', category: 'Forex' },
    ]);
    const requestUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestUrl.pathname).toBe('/api/symbols');
    expect(requestUrl.searchParams.get('quotedWithinDays')).toBe('7');
    expect(requestUrl.searchParams.has('liveOnly')).toBe(false);
  });

  test.each(['XAUUSD', 'Gold', 'EURUSD'])('searches BiQuote for %s with a capped result limit', async (query) => {
    fetchMock.mockResolvedValue(apiResponse([symbol('XAUUSD', 'Gold / US Dollar', 'Commodity')]));
    const service = await loadService();

    const symbols = await service.searchBiQuoteSymbols(query, undefined, 200);

    expect(symbols[0]?.name).toBe('XAUUSD');
    const requestUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(requestUrl.pathname).toBe('/api/symbols/search');
    expect(requestUrl.searchParams.get('q')).toBe(query);
    expect(requestUrl.searchParams.get('limit')).toBe('25');
  });

  test('caches the catalogue and expires it after its TTL', async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(apiResponse([symbol('EURUSD', 'Euro / US Dollar', 'Forex')]));
    const service = await loadService();

    await service.fetchBiQuoteCatalog();
    await service.fetchBiQuoteCatalog();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(15 * 60 * 1000 + 1);
    await service.fetchBiQuoteCatalog();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('loads symbol details and caches search results', async () => {
    fetchMock
      .mockResolvedValueOnce(apiResponse(symbol('XAUUSD', 'Gold / US Dollar', 'Commodity')))
      .mockResolvedValueOnce(apiResponse([symbol('XAUUSD', 'Gold / US Dollar', 'Commodity')]));
    const service = await loadService();

    await expect(service.fetchBiQuoteSymbolDetails('XAUUSD')).resolves.toMatchObject({
      name: 'XAUUSD',
      description: 'Gold / US Dollar',
    });
    await service.searchBiQuoteSymbols('Gold');
    await service.searchBiQuoteSymbols('Gold');

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://biquote.io/api/symbols/XAUUSD');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('reports network, timeout, and invalid-response failures', async () => {
    const service = await loadService();
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    await expect(service.fetchBiQuoteCatalog()).rejects.toThrow('biquote/network-error');

    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_url: string, options: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    );
    const pendingRequest = service.fetchBiQuoteCatalog();
    const timeoutAssertion = expect(pendingRequest).rejects.toThrow('biquote/timeout');
    await vi.advanceTimersByTimeAsync(8000);
    await timeoutAssertion;

    vi.useRealTimers();
    fetchMock.mockResolvedValue(apiResponse({ unexpected: true }));
    await expect(service.fetchBiQuoteCatalog()).rejects.toThrow('biquote/invalid-response');
  });
});
