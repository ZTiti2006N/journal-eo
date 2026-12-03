import { Capacitor } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { ScheduleResult } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import type { ActionPerformed, PushNotificationSchema, RegistrationError } from '@capacitor/push-notifications';

const DAILY_REMINDER_ID = 7001;
const PUSH_CHANNEL_ID = 'journal-trading';

let activePushListeners: PluginListenerHandle[] | null = null;
let pushRegistered = false;

function requireNativePlatform(): void {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('notifications/native-platform-required');
  }
}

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
  requireNativePlatform();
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

export async function scheduleDailyJournalReminder(hour: number, minute: number): Promise<boolean> {
  requireNativePlatform();
  if (!Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new Error('notifications/invalid-reminder-time');
  }

  await ensureLocalNotificationPermission();
  const result: ScheduleResult = await LocalNotifications.schedule({
    notifications: [
      {
        id: DAILY_REMINDER_ID,
        title: 'Complétez votre journal',
        body: 'Prenez un moment pour mettre à jour votre journal de trading.',
        schedule: { on: { hour, minute }, repeats: true },
      },
    ],
  });

  return Boolean(result.warning);
}

export async function cancelDailyJournalReminder(): Promise<void> {
  requireNativePlatform();
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
}

export async function registerPushNotifications(callbacks: {
  onToken: (token: string) => void;
  onReceived: (notification: PushNotificationSchema) => void;
  onAction: (action: ActionPerformed) => void;
  onError: (error: Error) => void;
}): Promise<() => Promise<void>> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('notifications/android-platform-required');
  }

  await stopPushNotificationListeners();
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive !== 'granted') {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== 'granted') {
    throw new Error('notifications/permission-denied');
  }

  await PushNotifications.createChannel({
    id: PUSH_CHANNEL_ID,
    name: 'Journal Trading',
    description: 'Notifications de votre journal de trading',
    importance: 3,
    visibility: 1,
  });

  const listeners: PluginListenerHandle[] = [];
  try {
    listeners.push(await PushNotifications.addListener('registration', ({ value }) => callbacks.onToken(value)));
    listeners.push(
      await PushNotifications.addListener('registrationError', (error: RegistrationError) =>
        callbacks.onError(new Error(error.error || 'notifications/push-registration-failed')),
      ),
    );
    listeners.push(await PushNotifications.addListener('pushNotificationReceived', callbacks.onReceived));
    listeners.push(await PushNotifications.addListener('pushNotificationActionPerformed', callbacks.onAction));
    activePushListeners = listeners;
    await PushNotifications.register();
    pushRegistered = true;
  } catch (error) {
    activePushListeners = null;
    await Promise.all(listeners.map((listener) => listener.remove()));
    throw error;
  }

  return stopPushNotificationListeners;
}

export async function stopPushNotificationListeners(): Promise<void> {
  const listeners = activePushListeners;
  activePushListeners = null;
  if (listeners) {
    await Promise.all(listeners.map((listener) => listener.remove()));
  }
}

export async function unregisterPushNotifications(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') {
    throw new Error('notifications/android-platform-required');
  }
  await stopPushNotificationListeners();
  if (pushRegistered) {
    pushRegistered = false;
    await PushNotifications.unregister();
  }
}
