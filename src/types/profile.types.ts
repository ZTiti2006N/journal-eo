import type { Timestamp } from 'firebase/firestore';

import type { CloudinaryProfilePhotoReference } from '@/types/auth/auth.types';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  initialCapital: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'MGA';
  photoURL?: string | null;
  photoPublicId?: string;
  photoCleanupPending?: CloudinaryProfilePhotoReference[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
