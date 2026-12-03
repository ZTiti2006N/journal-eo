import type { User } from 'firebase/auth';
import { getFirestore, doc, serverTimestamp, setDoc } from 'firebase/firestore';

import { firebaseApp } from './firebase';

export const db = firebaseApp ? getFirestore(firebaseApp) : null;

export async function createUserProfile(user: User, displayName: string): Promise<void> {
  if (!db) {
    throw new Error('firebase/not-configured');
  }

  const timestamp = serverTimestamp();

  await setDoc(doc(db, 'users', user.uid), {
    uid: user.uid,
    displayName,
    email: user.email ?? '',
    capital: 0,
    currency: 'USD',
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}
