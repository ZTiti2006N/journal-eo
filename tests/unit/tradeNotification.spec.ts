import { Timestamp } from 'firebase/firestore';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createTrade, updateTrade } from '@/services/trades/tradeService';
import type { TradeInput } from '@/types/trades/trade.types';

let accountCapital = 100;

const mocks = vi.hoisted(() => ({
  collection: vi.fn((_firestore: unknown, ...parts: string[]) => ({ path: parts.join('/') })),
  doc: vi.fn((reference: { path?: string }, ...parts: string[]) => {
    if (parts.length) {
      return { id: parts[parts.length - 1], path: `${reference.path ?? 'firestore'}/${parts.join('/')}` };
    }
    return { id: 'generated-0', path: `${reference.path}/generated-0` };
  }),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  transactionDelete: vi.fn(),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
  transactionUpdate: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    collection: mocks.collection,
    doc: mocks.doc,
    runTransaction: mocks.runTransaction,
    serverTimestamp: mocks.serverTimestamp,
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

function snapshot(data: Record<string, unknown> | null) {
  return {
    exists: () => data !== null,
    data: () => data ?? {},
  };
}

describe('trade notifications and account capital', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    accountCapital = 100;
    mocks.serverTimestamp.mockReturnValue('SERVER_TIMESTAMP');
    mocks.transactionGet.mockImplementation(async (reference: { path: string }) => {
      if (reference.path.endsWith('/tradingAccounts/account-1')) {
        return snapshot({ userId: 'user-1', currentCapital: accountCapital });
      }
      if (reference.path.endsWith('/trades/trade-1')) {
        return snapshot({ userId: 'user-1', accountId: 'account-1', result: 'LOSS', profit: -5 });
      }
      return snapshot(null);
    });
    mocks.runTransaction.mockImplementation(async (_firestore: unknown, callback: (transaction: unknown) => unknown) =>
      callback({
        get: mocks.transactionGet,
        set: mocks.transactionSet,
        update: mocks.transactionUpdate,
        delete: mocks.transactionDelete,
      }),
    );
  });

  test('writes an open trade, notification, and unchanged capital in a transaction', async () => {
    await expect(createTrade('user-1', 'account-1', trade)).resolves.toBe('generated-0');

    expect(mocks.transactionSet).toHaveBeenCalledTimes(2);
    expect(mocks.transactionSet.mock.calls[0]?.[0]).toMatchObject({ id: 'generated-0' });
    expect(mocks.transactionSet.mock.calls[0]?.[1]).toMatchObject({
      userId: 'user-1',
      accountId: 'account-1',
      symbol: 'NAS100',
      profit: 0,
    });
    expect(mocks.transactionSet.mock.calls[1]?.[1]).toMatchObject({
      title: 'Trade enregistré',
      message: 'NAS100 a été ajouté à votre journal.',
      type: 'trade',
      read: false,
    });
    expect(mocks.transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'firestore/tradingAccounts/account-1' }),
      { currentCapital: 100 },
    );
  });

  test('updates realized capital by the difference in trade profit', async () => {
    accountCapital = 95;
    await updateTrade('user-1', 'account-1', 'trade-1', {
      ...trade,
      symbol: ' eth usd ',
      result: 'WIN',
      profit: 20,
      exitPrice: 1.2,
      closedAt: Timestamp.now(),
    });

    expect(mocks.transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'firestore/tradingAccounts/account-1' }),
      { currentCapital: 120 },
    );
    expect(mocks.transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'firestore/trades/trade-1' }),
      expect.objectContaining({ symbol: 'ETHUSD', profit: 20 }),
    );
  });
});
