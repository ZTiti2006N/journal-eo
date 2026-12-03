import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createTradingAccount, getTradingAccount } from '@/services/tradingAccountService';

const mocks = vi.hoisted(() => ({
  addDoc: vi.fn(),
  collection: vi.fn((_firestore: unknown, ...parts: string[]) => ({ path: parts.join('/') })),
  doc: vi.fn((_firestore: unknown, ...parts: string[]) => ({ path: parts.join('/') })),
  getDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
}));

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: {} }));

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    addDoc: mocks.addDoc,
    collection: mocks.collection,
    doc: mocks.doc,
    getDoc: mocks.getDoc,
    serverTimestamp: mocks.serverTimestamp,
  };
});

describe('trading account service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.serverTimestamp.mockReturnValue('SERVER_TIMESTAMP');
    mocks.addDoc.mockResolvedValue({ id: 'account-1' });
  });

  test('creates an owned account with initial capital and matching current capital', async () => {
    await expect(
      createTradingAccount('user-1', {
        accountNumber: ' 123456 ',
        brokerName: ' FTMO ',
        accountType: 'propfirm',
        initialCapital: 10_000,
        currency: 'EUR',
      }),
    ).resolves.toBe('account-1');

    expect(mocks.addDoc).toHaveBeenCalledWith(
      { path: 'tradingAccounts' },
      expect.objectContaining({
        userId: 'user-1',
        accountNumber: '123456',
        brokerName: 'FTMO',
        accountType: 'propfirm',
        initialCapital: 10_000,
        currentCapital: 10_000,
        currency: 'EUR',
        createdAt: 'SERVER_TIMESTAMP',
      }),
    );
  });

  test('rejects invalid starting capital before writing', async () => {
    await expect(
      createTradingAccount('user-1', {
        accountNumber: '123456',
        brokerName: 'FTMO',
        accountType: 'propfirm',
        initialCapital: -1,
        currency: 'EUR',
      }),
    ).rejects.toThrow('trading-accounts/invalid-initial-capital');
    expect(mocks.addDoc).not.toHaveBeenCalled();
  });

  test('does not expose another user’s account', async () => {
    mocks.getDoc.mockResolvedValue({
      id: 'account-1',
      exists: () => true,
      data: () => ({
        userId: 'other-user',
        accountNumber: '123456',
        brokerName: 'FTMO',
        accountType: 'propfirm',
        initialCapital: 1000,
        currentCapital: 1000,
        currency: 'EUR',
        createdAt: { toDate: () => new Date() },
      }),
    });

    await expect(getTradingAccount('user-1', 'account-1')).resolves.toBeNull();
  });
});
