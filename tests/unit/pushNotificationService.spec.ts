import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  cancelDailyJournalReminder,
  registerPushNotifications,
  scheduleDailyJournalReminder,
  stopPushNotificationListeners,
} from '@/infrastructure/notifications/pushNotificationService';

const mocks = vi.hoisted(() => ({
  addListener: vi.fn(),
  cancel: vi.fn(),
  checkPermissions: vi.fn(),
  createChannel: vi.fn(),
  getPlatform: vi.fn(() => 'android'),
  isNativePlatform: vi.fn(() => true),
  listenerCallbacks: new Map<string, (payload: never) => void>(),
  listenerRemovers: [] as ReturnType<typeof vi.fn>[],
  register: vi.fn(),
  pushRequestPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  schedule: vi.fn(),
  unregister: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    getPlatform: mocks.getPlatform,
    isNativePlatform: mocks.isNativePlatform,
  },
}));

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    cancel: mocks.cancel,
    checkPermissions: mocks.checkPermissions,
    requestPermissions: mocks.requestPermissions,
    schedule: mocks.schedule,
  },
}));

vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: {
    addListener: mocks.addListener,
    createChannel: mocks.createChannel,
    register: mocks.register,
    requestPermissions: mocks.pushRequestPermissions,
    unregister: mocks.unregister,
  },
}));

describe('notification plugins', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listenerCallbacks.clear();
    mocks.listenerRemovers = [];
    mocks.getPlatform.mockReturnValue('android');
    mocks.isNativePlatform.mockReturnValue(true);
    mocks.checkPermissions.mockResolvedValue({ display: 'granted' });
    mocks.requestPermissions.mockResolvedValue({ receive: 'granted', display: 'granted' });
    mocks.pushRequestPermissions.mockResolvedValue({ receive: 'granted' });
    mocks.schedule.mockResolvedValue({ notifications: [], warning: { code: 'exact-alarm-unavailable' } });
    mocks.addListener.mockImplementation((eventName: string, callback: (payload: never) => void) => {
      mocks.listenerCallbacks.set(eventName, callback);
      const remove = vi.fn().mockResolvedValue(undefined);
      mocks.listenerRemovers.push(remove);
      return Promise.resolve({ remove });
    });
  });

  afterEach(async () => {
    await stopPushNotificationListeners();
  });

  test('schedules a repeating daily reminder and reports inexact alarm fallback', async () => {
    await expect(scheduleDailyJournalReminder(19, 45)).resolves.toBe(true);

    expect(mocks.schedule).toHaveBeenCalledWith({
      notifications: [
        expect.objectContaining({
          id: 7001,
          schedule: { on: { hour: 19, minute: 45 }, repeats: true },
        }),
      ],
    });
  });

  test('rejects invalid reminder time before requesting permission', async () => {
    await expect(scheduleDailyJournalReminder(24, 0)).rejects.toThrow('notifications/invalid-reminder-time');
    expect(mocks.requestPermissions).not.toHaveBeenCalled();
  });

  test('cancels the existing daily reminder by its stable ID', async () => {
    await cancelDailyJournalReminder();
    expect(mocks.cancel).toHaveBeenCalledWith({ notifications: [{ id: 7001 }] });
  });

  test('registers Android push listeners and forwards refreshed FCM tokens', async () => {
    const callbacks = {
      onToken: vi.fn(),
      onReceived: vi.fn(),
      onAction: vi.fn(),
      onError: vi.fn(),
    };
    const stop = await registerPushNotifications(callbacks);

    expect(mocks.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'journal-trading', name: 'Journal Trading' }),
    );
    expect(mocks.register).toHaveBeenCalledOnce();
    mocks.listenerCallbacks.get('registration')?.({ value: 'refreshed-token' } as never);
    expect(callbacks.onToken).toHaveBeenCalledWith('refreshed-token');

    await stop();
    expect(mocks.listenerRemovers).toHaveLength(4);
    expect(mocks.listenerRemovers.every((remove) => remove.mock.calls.length === 1)).toBe(true);
  });

  test('does not request push registration on non-Android platforms', async () => {
    mocks.getPlatform.mockReturnValue('web');

    await expect(
      registerPushNotifications({
        onToken: vi.fn(),
        onReceived: vi.fn(),
        onAction: vi.fn(),
        onError: vi.fn(),
      }),
    ).rejects.toThrow('notifications/android-platform-required');
    expect(mocks.register).not.toHaveBeenCalled();
  });
});
