import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updateTradeImages } from '@/services/trades/tradeService';
import type { TradeImage } from '@/types/trades/trade.types';

const mocks = vi.hoisted(() => ({
  updateDoc: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    doc: vi.fn((_firestore: unknown, ...parts: unknown[]) => parts.join('/')),
    updateDoc: mocks.updateDoc,
  };
});

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: {} }));

describe('trade image references', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

    await updateTradeImages('user-1', 'trade-1', images);

    expect(mocks.updateDoc).toHaveBeenCalledWith(
      'users/user-1/trades/trade-1',
      expect.objectContaining({
        imageUrls: images.map((image) => image.secureUrl),
        imagePublicIds: images.map((image) => image.publicId),
      }),
    );
  });

  test('clears both reference lists when removing all images', async () => {
    await updateTradeImages('user-1', 'trade-1', []);

    expect(mocks.updateDoc).toHaveBeenCalledWith(
      'users/user-1/trades/trade-1',
      expect.objectContaining({ imageUrls: [], imagePublicIds: [] }),
    );
  });
});
