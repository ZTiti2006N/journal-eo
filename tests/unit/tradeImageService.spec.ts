import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updateTradeImages } from '@/services/trades/tradeService';
import type { TradeImage } from '@/types/trades/trade.types';

const mocks = vi.hoisted(() => ({
  doc: vi.fn((_firestore: unknown, ...parts: string[]) => ({ path: parts.join('/') })),
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  transactionGet: vi.fn(),
  transactionUpdate: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    doc: mocks.doc,
    runTransaction: mocks.runTransaction,
    serverTimestamp: mocks.serverTimestamp,
  };
});

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: {} }));

describe('trade image references', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.runTransaction.mockImplementation(async (_firestore: unknown, callback: (transaction: unknown) => unknown) =>
      callback({
        get: mocks.transactionGet,
        update: mocks.transactionUpdate,
      }),
    );
    mocks.transactionGet.mockResolvedValue({
      exists: () => true,
      data: () => ({ userId: 'user-1', accountId: 'account-1' }),
    });
  });

  test('stores image URLs and Cloudinary IDs as aligned fields', async () => {
    const images: TradeImage[] = [
      {
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/chart.png',
        publicId: 'trades/chart',
      },
      {
        secureUrl: 'https://example.com/external.png',
        publicId: null,
      },
    ];

    await updateTradeImages('user-1', 'account-1', 'trade-1', images);

    expect(mocks.transactionUpdate).toHaveBeenCalledWith(
      { path: 'trades/trade-1' },
      expect.objectContaining({
        imageUrls: images.map((image) => image.secureUrl),
        imagePublicIds: images.map((image) => image.publicId),
      }),
    );
  });

  test('clears both reference lists when removing all images', async () => {
    await updateTradeImages('user-1', 'account-1', 'trade-1', []);

    expect(mocks.transactionUpdate).toHaveBeenCalledWith(
      { path: 'trades/trade-1' },
      expect.objectContaining({ imageUrls: [], imagePublicIds: [] }),
    );
  });
});
