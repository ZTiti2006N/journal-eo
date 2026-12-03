import type { User } from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type { UserDocument } from '@/types/auth/auth.types';

export type UserProfileChanges = Partial<
  Pick<
    UserDocument,
    'displayName' | 'email' | 'initialCapital' | 'currency' | 'photoURL' | 'photoPublicId' | 'photoCleanupPending'
  >
>;

export async function createUserDocument(user: User, displayName: string): Promise<void> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  const timestamp = serverTimestamp();
  const userDocument: UserDocument = {
    uid: user.uid,
    displayName: displayName.trim(),
    email: user.email ?? '',
    currency: 'USD',
    initialCapital: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  await setDoc(doc(db, 'users', user.uid), userDocument);
}

export async function getUserDocument(uid: string): Promise<UserDocument | null> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data() as UserDocument;
}

export async function ensureUserDocument(user: User): Promise<UserDocument> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }
  const email = user.email;
  if (!email) {
    throw new Error('profile/email-unavailable');
  }

  const displayName = user.displayName?.trim() ?? '';
  if (displayName.length > 80) {
    throw new Error('profile/display-name-too-long');
  }

  const userRef = doc(db, 'users', user.uid);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(userRef);
    if (snapshot.exists()) {
      return snapshot.data() as UserDocument;
    }

    const timestamp = serverTimestamp();
    const userDocument: UserDocument = {
      uid: user.uid,
      displayName,
      email,
      currency: 'USD',
      initialCapital: 0,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    transaction.set(userRef, userDocument);
    return userDocument;
  });
}

export async function updateUserDocument(uid: string, changes: UserProfileChanges): Promise<void> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  if (
    changes.initialCapital !== undefined &&
    (!Number.isFinite(changes.initialCapital) || changes.initialCapital < 0)
  ) {
    throw new Error('profile/invalid-initial-capital');
  }
  if (changes.currency !== undefined && !['USD', 'EUR', 'GBP', 'MGA'].includes(changes.currency)) {
    throw new Error('profile/invalid-currency');
  }

  await updateDoc(doc(db, 'users', uid), {
    ...changes,
    updatedAt: serverTimestamp(),
  });
}
