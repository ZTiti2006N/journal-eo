import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';

async function ensureLocalNotificationPermission(): Promise<void> {
  let permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    permission = await LocalNotifications.requestPermissions();
  }
  if (permission.display !== 'granted') {
    throw new Error('notifications/permission-denied');
  }
}

export async function notifyTradeSaved(symbol: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('notifications/native-platform-required');
  }

  await ensureLocalNotificationPermission();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: Math.floor(Date.now() % 2_147_483_647),
        title: 'Journal Trading',
        body: `Le trade ${symbol} a été enregistré.`,
        schedule: { at: new Date(Date.now() + 1_000) },
      },
    ],
  });
}

export async function scheduleDailyJournalReminder(hour: number, minute: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('notifications/native-platform-required');
  }
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new Error('notifications/invalid-reminder-time');
  }

  await ensureLocalNotificationPermission();
  await LocalNotifications.schedule({
    notifications: [
      {
        id: 7001,
        title: 'Complétez votre journal',
        body: 'Prenez un moment pour mettre à jour votre journal de trading.',
        schedule: { on: { hour, minute }, repeats: true },
      },
    ],
  });
}

export async function registerPushNotifications(callbacks: {
  onToken: (token: string) => void;
  onReceived: (notification: unknown) => void;
  onAction: (action: unknown) => void;
}): Promise<() => Promise<void>> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('notifications/native-platform-required');
  }

  const permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') {
    throw new Error('notifications/permission-denied');
  }

  const listeners = await Promise.all([
    PushNotifications.addListener('registration', ({ value }) => callbacks.onToken(value)),
    PushNotifications.addListener('pushNotificationReceived', (notification) => callbacks.onReceived(notification)),
    PushNotifications.addListener('pushNotificationActionPerformed', (action) => callbacks.onAction(action)),
  ]);

  try {
    await PushNotifications.register();
  } catch (error) {
    await Promise.all(listeners.map((listener) => listener.remove()));
    throw error;
  }

  return async () => {
    await Promise.all(listeners.map((listener) => listener.remove()));
  };
}
