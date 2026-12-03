const FX_BROKERS_API_URL = 'https://fx-brokers.info/api/v1/brokers';
const REQUEST_TIMEOUT_MS = 8_000;

interface FxBrokerRecord {
  name?: unknown;
  title?: unknown;
  brokerName?: unknown;
}

function extractBrokerName(item: unknown): string {
  if (typeof item === 'string') {
    return item.trim();
  }
  if (!item || typeof item !== 'object') {
    return '';
  }
  const record = item as FxBrokerRecord;
  const candidate = record.name ?? record.brokerName ?? record.title;
  return typeof candidate === 'string' ? candidate.trim() : '';
}

export async function fetchFxBrokers(): Promise<string[]> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(FX_BROKERS_API_URL, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`fx-brokers/http-${response.status}`);
    }

    const payload: unknown = await response.json();
    const rawList = Array.isArray(payload)
      ? payload
      : payload && typeof payload === 'object'
        ? ((payload as { brokers?: unknown; data?: unknown }).brokers ??
          (payload as { data?: unknown }).data ??
          [])
        : [];

    if (!Array.isArray(rawList)) {
      return [];
    }

    const uniqueNames = new Set<string>();
    for (const item of rawList) {
      const name = extractBrokerName(item);
      if (name) {
        uniqueNames.add(name);
      }
    }

    return Array.from(uniqueNames).sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
