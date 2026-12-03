import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import type { UserDocument } from '@/types/auth/auth.types';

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
