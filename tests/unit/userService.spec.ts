import type { User } from 'firebase/auth';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ensureUserDocument } from '@/services/auth/userService';

const mocks = vi.hoisted(() => ({
  runTransaction: vi.fn(),
  serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
}));

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: { type: 'firestore' } }));

vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db: unknown, ...parts: string[]) => parts.join('/')),
  getDoc: vi.fn(),
  runTransaction: (...args: unknown[]) => mocks.runTransaction(...args),
  serverTimestamp: () => mocks.serverTimestamp(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
}));

function createUser(overrides: Partial<User> = {}): User {
  return {
    uid: 'user-1',
    email: 'trader@example.com',
    displayName: ' Trader ',
    photoURL: null,
    ...overrides,
  } as unknown as User;
}

describe('user service profile recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.serverTimestamp.mockReturnValue('SERVER_TIMESTAMP');
    mocks.runTransaction.mockImplementation(async (...args: unknown[]) => {
      const callback = args[1] as (transaction: unknown) => Promise<unknown>;
      return callback({
        get: (...getArgs: unknown[]) => mocks.transactionGet(...getArgs),
        set: (...setArgs: unknown[]) => mocks.transactionSet(...setArgs),
      });
    });
  });

  test('creates safe defaults only when the authenticated user document is missing', async () => {
    mocks.transactionGet.mockResolvedValue({ exists: () => false });

    await expect(ensureUserDocument(createUser({ photoURL: 'https://example.com/avatar.jpg' }))).resolves.toMatchObject(
      {
        uid: 'user-1',
        displayName: 'Trader',
        email: 'trader@example.com',
        currency: 'USD',
        initialCapital: 0,
      },
    );
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      'users/user-1',
      expect.objectContaining({
        uid: 'user-1',
        displayName: 'Trader',
        email: 'trader@example.com',
        currency: 'USD',
        initialCapital: 0,
        createdAt: 'SERVER_TIMESTAMP',
        updatedAt: 'SERVER_TIMESTAMP',
      }),
    );
    expect(mocks.transactionSet.mock.calls[0][1]).not.toHaveProperty('photoURL');
  });

  test('returns an existing profile without overwriting user settings', async () => {
    const existingProfile = {
      uid: 'user-1',
      displayName: 'Existing profile',
      email: 'trader@example.com',
      currency: 'EUR',
      initialCapital: 500,
    };
    mocks.transactionGet.mockResolvedValue({
      exists: () => true,
      data: () => existingProfile,
    });

    await expect(ensureUserDocument(createUser())).resolves.toEqual(existingProfile);
    expect(mocks.transactionSet).not.toHaveBeenCalled();
  });
});
