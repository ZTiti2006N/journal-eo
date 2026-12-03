import { Timestamp } from 'firebase/firestore';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  deleteNotification,
  getNotificationPreferences,
  markNotificationAsRead,
  saveNotificationPreferences,
  subscribeToNotifications,
} from '@/infrastructure/notifications/notificationService';

const mocks = vi.hoisted(() => ({
  deleteDoc: vi.fn(),
  doc: vi.fn((_firestore: unknown, ...parts: unknown[]) => parts.join('/')),
  getDoc: vi.fn(),
  onSnapshot: vi.fn(),
  updateDoc: vi.fn(),
  setDoc: vi.fn(),
}));

vi.mock('firebase/firestore', async (importOriginal) => {
  const firestore = await importOriginal();
  return {
    ...firestore,
    collection: vi.fn((_firestore: unknown, ...parts: unknown[]) => parts.join('/')),
    deleteDoc: mocks.deleteDoc,
    doc: mocks.doc,
    getDoc: mocks.getDoc,
    onSnapshot: mocks.onSnapshot,
    orderBy: vi.fn((...parts: unknown[]) => parts),
    query: vi.fn((...parts: unknown[]) => parts),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
    setDoc: mocks.setDoc,
    updateDoc: mocks.updateDoc,
    where: vi.fn((...parts: unknown[]) => parts),
  };
});

vi.mock('@/infrastructure/firebase/firestore', () => ({ db: {} }));

describe('notification service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('uses disabled daily reminders when no preference document exists', async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false });

    await expect(getNotificationPreferences('user-1')).resolves.toEqual({
      dailyReminderEnabled: false,
      dailyReminderHour: 20,
      dailyReminderMinute: 0,
    });
  });

  test('rejects invalid reminder settings and saves valid preferences', async () => {
    await expect(
      saveNotificationPreferences('user-1', {
        dailyReminderEnabled: true,
        dailyReminderHour: 24,
        dailyReminderMinute: 0,
      }),
    ).rejects.toThrow('notifications/preferences-invalid');
    expect(mocks.setDoc).not.toHaveBeenCalled();

    await saveNotificationPreferences('user-1', {
      dailyReminderEnabled: true,
      dailyReminderHour: 8,
      dailyReminderMinute: 30,
    });
    expect(mocks.setDoc).toHaveBeenCalledWith(
      'users/user-1/settings/notifications',
      expect.objectContaining({
        dailyReminderEnabled: true,
        dailyReminderHour: 8,
        dailyReminderMinute: 30,
        updatedAt: 'SERVER_TIMESTAMP',
      }),
    );
  });

  test('converts notification documents and keeps their Firestore IDs', () => {
    const createdAt = Timestamp.fromDate(new Date('2026-01-02T03:04:00Z'));
    const onChange = vi.fn();
    const onError = vi.fn();
    const unsubscribe = vi.fn();
    mocks.onSnapshot.mockImplementation((_query, callback) => {
      callback({
        docs: [
          {
            id: 'notice-1',
            data: () => ({
              title: 'Trade enregistré',
              message: 'EURUSD a été ajouté.',
              type: 'trade',
              read: false,
              createdAt,
            }),
          },
        ],
      });
      return unsubscribe;
    });

    expect(subscribeToNotifications('user-1', onChange, onError)).toBe(unsubscribe);
    expect(onChange).toHaveBeenCalledWith([
      {
        id: 'notice-1',
        title: 'Trade enregistré',
        message: 'EURUSD a été ajouté.',
        type: 'trade',
        read: false,
        createdAt,
      },
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  test('marks a notification read and deletes only the selected notification', async () => {
    await markNotificationAsRead('user-1', 'notice-1');
    await deleteNotification('user-1', 'notice-1');

    expect(mocks.updateDoc).toHaveBeenCalledWith('users/user-1/notifications/notice-1', { read: true });
    expect(mocks.deleteDoc).toHaveBeenCalledWith('users/user-1/notifications/notice-1');
  });
});
