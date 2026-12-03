import { Capacitor } from '@capacitor/core';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import type { User } from 'firebase/auth';

import { ensureUserDocument, getUserDocument, updateUserDocument } from '@/services/auth/userService';
import type { UserDocument } from '@/types/auth/auth.types';

function isProfilePhotoReference(value: unknown): value is { secureUrl: string; publicId: string } {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const photo = value as Record<string, unknown>;
  return typeof photo.secureUrl === 'string' && typeof photo.publicId === 'string';
}

export function hasPasswordProvider(user: User): boolean {
  return user.providerData.some((provider) => provider.providerId === 'password');
}

export function canReauthenticateForProfileEmail(user: User): boolean {
  return (
    hasPasswordProvider(user) ||
    (user.providerData.some((provider) => provider.providerId === 'google.com') && !Capacitor.isNativePlatform())
  );
}

async function reauthenticateUser(user: User, currentPassword?: string): Promise<void> {
  if (hasPasswordProvider(user)) {
    if (!user.email) {
      throw new Error('profile/email-unavailable');
    }
    if (!currentPassword) {
      throw new Error('profile/current-password-required');
    }

    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    return;
  }

  if (user.providerData.some((provider) => provider.providerId === 'google.com') && !Capacitor.isNativePlatform()) {
    await reauthenticateWithPopup(user, new GoogleAuthProvider());
    return;
  }

  throw new Error('profile/reauthentication-unavailable');
}

export async function saveProfileDetails(
  user: User,
  changes: Pick<UserDocument, 'displayName' | 'initialCapital' | 'currency'>,
): Promise<void> {
  await updateUserDocument(user.uid, changes);
  try {
    await updateProfile(user, { displayName: changes.displayName });
  } catch (error) {
    throw new Error('profile/auth-display-name-sync-failed', { cause: error });
  }
}

export async function saveProfilePhoto(user: User, photoURL: string, photoPublicId: string): Promise<void> {
  const currentProfile = await getUserDocument(user.uid);
  if (!currentProfile) {
    throw new Error('profile/user-not-found');
  }

  const existingCleanupQueue = currentProfile.photoCleanupPending ?? [];
  if (!Array.isArray(existingCleanupQueue) || existingCleanupQueue.some((photo) => !isProfilePhotoReference(photo))) {
    throw new Error('profile/photo-cleanup-list-invalid');
  }

  const cleanupPending = [...existingCleanupQueue];
  if (
    currentProfile.photoURL &&
    currentProfile.photoPublicId &&
    currentProfile.photoPublicId !== photoPublicId &&
    !cleanupPending.some((photo) => photo.publicId === currentProfile.photoPublicId)
  ) {
    cleanupPending.push({
      secureUrl: currentProfile.photoURL,
      publicId: currentProfile.photoPublicId,
    });
  }

  await updateUserDocument(user.uid, {
    photoURL,
    photoPublicId,
    photoCleanupPending: cleanupPending,
  });
  try {
    await updateProfile(user, { photoURL });
  } catch (error) {
    throw new Error('profile/auth-photo-sync-failed', { cause: error });
  }
}

export async function requestEmailChange(user: User, nextEmail: string, currentPassword?: string): Promise<void> {
  const cleanEmail = nextEmail.trim();
  if (!cleanEmail || cleanEmail.toLowerCase() === user.email?.toLowerCase()) {
    throw new Error('profile/invalid-new-email');
  }

  await reauthenticateUser(user, currentPassword);
  await verifyBeforeUpdateEmail(user, cleanEmail);
}

export async function changeAccountPassword(user: User, currentPassword: string, nextPassword: string): Promise<void> {
  if (!hasPasswordProvider(user)) {
    throw new Error('profile/password-provider-required');
  }
  if (nextPassword.length < 6) {
    throw new Error('profile/weak-password');
  }

  await reauthenticateUser(user, currentPassword);
  await updatePassword(user, nextPassword);
}

export async function refreshUserProfile(user: User): Promise<UserDocument | null> {
  await reload(user);
  await user.getIdToken(true);

  let profile = await getUserDocument(user.uid);
  if (!profile) {
    profile = await ensureUserDocument(user);
  }
  if (profile && user.email && profile.email !== user.email) {
    await updateUserDocument(user.uid, { email: user.email });
    profile = await getUserDocument(user.uid);
  }

  return profile;
}
