import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '@/infrastructure/firebase/firestore';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '@/types/notification.types';
import type { NotificationPreferences, UserNotification } from '@/types/notification.types';

const DEVICE_ID_STORAGE_PREFIX = 'journal-trading-push-device:';

function requireDb() {
  if (!db) {
    throw new Error('firebase/not-configured');
  }
  return db;
}

function toUserNotification(id: string, value: unknown): UserNotification {
  if (typeof value !== 'object' || value === null) {
    throw new Error('notifications/invalid-record');
  }

  const data = value as Record<string, unknown>;
  if (
    typeof data.title !== 'string' ||
    typeof data.message !== 'string' ||
    typeof data.type !== 'string' ||
    typeof data.read !== 'boolean' ||
    !(data.createdAt instanceof Timestamp)
  ) {
    throw new Error('notifications/invalid-record');
  }

  return {
    id,
    title: data.title,
    message: data.message,
    type: data.type,
    read: data.read,
    createdAt: data.createdAt,
  };
}

function isValidPreferences(value: unknown): value is NotificationPreferences {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const preferences = value as Record<string, unknown>;
  return (
    typeof preferences.dailyReminderEnabled === 'boolean' &&
    Number.isInteger(preferences.dailyReminderHour) &&
    Number(preferences.dailyReminderHour) >= 0 &&
    Number(preferences.dailyReminderHour) <= 23 &&
    Number.isInteger(preferences.dailyReminderMinute) &&
    Number(preferences.dailyReminderMinute) >= 0 &&
    Number(preferences.dailyReminderMinute) <= 59
  );
}

export function subscribeToNotifications(
  uid: string,
  onChange: (notifications: UserNotification[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const notificationsQuery = query(collection(firestore, 'users', uid, 'notifications'), orderBy('createdAt', 'desc'));

  return onSnapshot(
    notificationsQuery,
    (snapshot) => {
      try {
        onChange(
          snapshot.docs.map((notificationDoc) => toUserNotification(notificationDoc.id, notificationDoc.data())),
        );
      } catch (error) {
        onError(error instanceof Error ? error : new Error('notifications/invalid-record'));
      }
    },
    onError,
  );
}

export function subscribeToUnreadNotificationCount(
  uid: string,
  onChange: (count: number) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const firestore = requireDb();
  const unreadQuery = query(collection(firestore, 'users', uid, 'notifications'), where('read', '==', false));

  return onSnapshot(unreadQuery, (snapshot) => onChange(snapshot.size), onError);
}

export async function markNotificationAsRead(uid: string, notificationId: string): Promise<void> {
  const firestore = requireDb();
  await updateDoc(doc(firestore, 'users', uid, 'notifications', notificationId), { read: true });
}

export async function deleteNotification(uid: string, notificationId: string): Promise<void> {
  const firestore = requireDb();
  await deleteDoc(doc(firestore, 'users', uid, 'notifications', notificationId));
}

export async function getNotificationPreferences(uid: string): Promise<NotificationPreferences> {
  const firestore = requireDb();
  const snapshot = await getDoc(doc(firestore, 'users', uid, 'settings', 'notifications'));
  if (!snapshot.exists()) {
    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }

  const preferences = snapshot.data();
  if (!isValidPreferences(preferences)) {
    throw new Error('notifications/preferences-invalid');
  }

  return {
    dailyReminderEnabled: preferences.dailyReminderEnabled,
    dailyReminderHour: Number(preferences.dailyReminderHour),
    dailyReminderMinute: Number(preferences.dailyReminderMinute),
  };
}

export async function saveNotificationPreferences(uid: string, preferences: NotificationPreferences): Promise<void> {
  if (!isValidPreferences(preferences)) {
    throw new Error('notifications/preferences-invalid');
  }

  const firestore = requireDb();
  await setDoc(doc(firestore, 'users', uid, 'settings', 'notifications'), {
    ...preferences,
    updatedAt: serverTimestamp(),
  });
}

function getDeviceId(uid: string): string {
  const storageKey = `${DEVICE_ID_STORAGE_PREFIX}${uid}`;
  const savedId = getSavedDeviceId(uid);
  if (savedId) {
    return savedId;
  }

  const deviceId = crypto.randomUUID();
  localStorage.setItem(storageKey, deviceId);
  return deviceId;
}

function getSavedDeviceId(uid: string): string | null {
  try {
    return localStorage.getItem(`${DEVICE_ID_STORAGE_PREFIX}${uid}`);
  } catch {
    throw new Error('notifications/device-storage-unavailable');
  }
}

function getPushDeviceRef(uid: string, deviceId = getDeviceId(uid)) {
  const firestore = requireDb();
  return doc(firestore, 'users', uid, 'devices', deviceId);
}

export async function savePushDeviceToken(uid: string, token: string): Promise<void> {
  const cleanToken = token.trim();
  if (!cleanToken || cleanToken.length > 4096) {
    throw new Error('notifications/invalid-push-token');
  }

  await setDoc(
    getPushDeviceRef(uid),
    {
      token: cleanToken,
      platform: 'android',
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function hasPushDeviceToken(uid: string): Promise<boolean> {
  const deviceId = getSavedDeviceId(uid);
  if (!deviceId) {
    return false;
  }
  const snapshot = await getDoc(getPushDeviceRef(uid, deviceId));
  return snapshot.exists() && typeof snapshot.data().token === 'string';
}

export async function deletePushDeviceToken(uid: string): Promise<void> {
  const deviceId = getSavedDeviceId(uid);
  if (deviceId) {
    await deleteDoc(getPushDeviceRef(uid, deviceId));
  }
}
