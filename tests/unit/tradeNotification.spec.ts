import { Timestamp } from 'firebase/firestore';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createTrade, updateTrade } from '@/services/trades/tradeService';
import type { TradeInput } from '@/types/trades/trade.types';

const mocks = vi.hoisted(() => {
  let documentId = 0;
  return {
    batchCommit: vi.fn(),
    batchSet: vi.fn(),
    collection: vi.fn((_firestore: unknown, ...parts: unknown[]) => parts.join('/')),
    doc: vi.fn((_reference: unknown) => ({ id: `generated-${documentId++}` })),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
    updateDoc: vi.fn(),
    writeBatch: vi.fn(),
  };
});

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    collection: mocks.collection,
    doc: mocks.doc,
    serverTimestamp: mocks.serverTimestamp,
    updateDoc: mocks.updateDoc,
    writeBatch: mocks.writeBatch,
  };
});

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: {} }));

const trade: TradeInput = {
  symbol: ' nas 100 ',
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
  imageUrls: [],
  openedAt: Timestamp.now(),
  closedAt: null,
};

describe('trade notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.writeBatch.mockReturnValue({
      set: mocks.batchSet,
      commit: mocks.batchCommit,
    });
    mocks.batchCommit.mockResolvedValue(undefined);
    mocks.updateDoc.mockResolvedValue(undefined);
  });

  test('writes the trade and its real activity notification in one Firestore batch', async () => {
    await expect(createTrade('user-1', trade)).resolves.toBe('generated-0');

    expect(mocks.batchSet).toHaveBeenCalledTimes(2);
    expect(mocks.batchSet.mock.calls[0]?.[0]).toMatchObject({ id: 'generated-0' });
    expect(mocks.batchSet.mock.calls[0]?.[1]).toMatchObject({
      symbol: 'NAS100',
      profit: 0,
    });
    expect(mocks.batchSet.mock.calls[1]?.[0]).toMatchObject({ id: 'generated-1' });
    expect(mocks.batchSet.mock.calls[1]?.[1]).toMatchObject({
      title: 'Trade enregistré',
      message: 'NAS100 a été ajouté à votre journal.',
      type: 'trade',
      read: false,
    });
    expect(mocks.batchCommit).toHaveBeenCalledOnce();
  });

  test('normalizes custom symbols when updating a trade', async () => {
    await updateTrade('user-1', 'trade-1', { ...trade, symbol: ' eth usd ' });

    expect(mocks.updateDoc.mock.calls[0]?.[1]).toMatchObject({ symbol: 'ETHUSD' });
  });
});
