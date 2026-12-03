import type { User } from 'firebase/auth';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  changeAccountPassword,
  refreshUserProfile,
  requestEmailChange,
  saveProfileDetails,
  saveProfilePhoto,
} from '@/services/auth/profileService';

const mocks = vi.hoisted(() => ({
  changeOrder: [] as string[],
  changeUserDocument: vi.fn(),
  ensureUserDocument: vi.fn(),
  emailCredential: vi.fn(() => 'EMAIL_CREDENTIAL'),
  getUserDocument: vi.fn(),
  isNativePlatform: vi.fn(() => false),
  reauthenticateWithCredential: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  reload: vi.fn(),
  updatePassword: vi.fn(),
  updateProfile: vi.fn(),
  verifyBeforeUpdateEmail: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => mocks.isNativePlatform() },
}));

vi.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: (...args: unknown[]) => mocks.emailCredential(...args) },
  GoogleAuthProvider: class {},
  reauthenticateWithCredential: (...args: unknown[]) => mocks.reauthenticateWithCredential(...args),
  reauthenticateWithPopup: (...args: unknown[]) => mocks.reauthenticateWithPopup(...args),
  reload: (...args: unknown[]) => mocks.reload(...args),
  updatePassword: (...args: unknown[]) => mocks.updatePassword(...args),
  updateProfile: (...args: unknown[]) => mocks.updateProfile(...args),
  verifyBeforeUpdateEmail: (...args: unknown[]) => mocks.verifyBeforeUpdateEmail(...args),
}));

vi.mock('@/services/auth/userService', () => ({
  ensureUserDocument: (...args: unknown[]) => mocks.ensureUserDocument(...args),
  getUserDocument: (...args: unknown[]) => mocks.getUserDocument(...args),
  updateUserDocument: (...args: unknown[]) => mocks.changeUserDocument(...args),
}));

function createUser(providerId: string, email = 'trader@example.com'): User {
  return {
    uid: 'user-1',
    email,
    providerData: [{ providerId }],
    getIdToken: vi.fn().mockResolvedValue('token'),
  } as unknown as User;
}

describe('profile service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.changeOrder.length = 0;
    mocks.isNativePlatform.mockReturnValue(false);
    mocks.changeUserDocument.mockResolvedValue(undefined);
    mocks.reauthenticateWithCredential.mockResolvedValue(undefined);
    mocks.reauthenticateWithPopup.mockResolvedValue(undefined);
    mocks.reload.mockResolvedValue(undefined);
    mocks.updatePassword.mockResolvedValue(undefined);
    mocks.updateProfile.mockResolvedValue(undefined);
    mocks.verifyBeforeUpdateEmail.mockResolvedValue(undefined);
  });

  test('reauthenticates before sending an email verification link', async () => {
    const user = createUser('password');
    mocks.reauthenticateWithCredential.mockImplementation(async () => {
      mocks.changeOrder.push('reauthenticate');
    });
    mocks.verifyBeforeUpdateEmail.mockImplementation(async () => {
      mocks.changeOrder.push('verify-email');
    });

    await requestEmailChange(user, 'new@example.com', 'current-password');

    expect(mocks.emailCredential).toHaveBeenCalledWith('trader@example.com', 'current-password');
    expect(mocks.changeOrder).toEqual(['reauthenticate', 'verify-email']);
    expect(mocks.verifyBeforeUpdateEmail).toHaveBeenCalledWith(user, 'new@example.com');
  });

  test('refuses Google reauthentication on a native platform', async () => {
    mocks.isNativePlatform.mockReturnValue(true);

    await expect(requestEmailChange(createUser('google.com'), 'new@example.com')).rejects.toThrow(
      'profile/reauthentication-unavailable',
    );
    expect(mocks.reauthenticateWithPopup).not.toHaveBeenCalled();
  });

  test('reauthenticates before changing a password', async () => {
    const user = createUser('password');
    mocks.reauthenticateWithCredential.mockImplementation(async () => {
      mocks.changeOrder.push('reauthenticate');
    });
    mocks.updatePassword.mockImplementation(async () => {
      mocks.changeOrder.push('update-password');
    });

    await changeAccountPassword(user, 'current-password', 'new-password');

    expect(mocks.changeOrder).toEqual(['reauthenticate', 'update-password']);
  });

  test('persists profile settings and refreshes the Firestore email after verification', async () => {
    const user = createUser('password', 'new@example.com');
    await saveProfileDetails(user, { displayName: 'Trader', currency: 'EUR', initialCapital: 250 });
    expect(mocks.changeUserDocument).toHaveBeenCalledWith('user-1', {
      displayName: 'Trader',
      currency: 'EUR',
      initialCapital: 250,
    });

    mocks.getUserDocument.mockResolvedValueOnce({ email: 'old@example.com' }).mockResolvedValueOnce({
      email: 'new@example.com',
    });
    await expect(refreshUserProfile(user)).resolves.toEqual({ email: 'new@example.com' });
    expect(mocks.changeUserDocument).toHaveBeenCalledWith('user-1', { email: 'new@example.com' });
    expect(mocks.ensureUserDocument).not.toHaveBeenCalled();
    expect(user.getIdToken).toHaveBeenCalledWith(true);
  });

  test('keeps replaced Cloudinary photo references for later secure cleanup', async () => {
    const user = createUser('password');
    mocks.getUserDocument.mockResolvedValue({
      photoURL: 'https://res.cloudinary.com/cloud/image/upload/old.jpg',
      photoPublicId: 'profiles/old',
      photoCleanupPending: [
        { secureUrl: 'https://res.cloudinary.com/cloud/image/upload/older.jpg', publicId: 'profiles/older' },
      ],
    });

    await saveProfilePhoto(user, 'https://res.cloudinary.com/cloud/image/upload/new.jpg', 'profiles/new');

    expect(mocks.changeUserDocument).toHaveBeenCalledWith('user-1', {
      photoURL: 'https://res.cloudinary.com/cloud/image/upload/new.jpg',
      photoPublicId: 'profiles/new',
      photoCleanupPending: [
        { secureUrl: 'https://res.cloudinary.com/cloud/image/upload/older.jpg', publicId: 'profiles/older' },
        { secureUrl: 'https://res.cloudinary.com/cloud/image/upload/old.jpg', publicId: 'profiles/old' },
      ],
    });
  });

  test('recovers a missing legacy profile without replacing existing profile documents', async () => {
    const user = createUser('password');
    const restoredProfile = {
      uid: 'user-1',
      email: 'trader@example.com',
      displayName: 'Trader',
      currency: 'USD',
      initialCapital: 0,
    };
    mocks.getUserDocument.mockResolvedValue(null);
    mocks.ensureUserDocument.mockResolvedValue(restoredProfile);

    await expect(refreshUserProfile(user)).resolves.toEqual(restoredProfile);
    expect(mocks.ensureUserDocument).toHaveBeenCalledWith(user);
    expect(mocks.changeUserDocument).not.toHaveBeenCalled();
  });
});
