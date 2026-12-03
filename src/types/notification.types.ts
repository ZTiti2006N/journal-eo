import type { Timestamp } from 'firebase/firestore';

export interface UserNotification {
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: Timestamp;
}
