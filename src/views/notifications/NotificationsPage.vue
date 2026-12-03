<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Notifications</ion-title>
        <ion-badge v-if="unreadCount > 0" slot="end" color="danger">{{ unreadCount }} non lue(s)</ion-badge>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <p v-if="errorMessage" class="message error-message" role="alert">{{ errorMessage }}</p>
        <p v-if="successMessage" class="message success-message" role="status">{{ successMessage }}</p>

        <section class="page-section">
          <div class="section-heading">
            <h1>Préférences</h1>
            <p>Les rappels utilisent les notifications locales de cet appareil.</p>
          </div>
          <NotificationSettings
            :preferences="preferences"
            :saving="savingPreferences || loadingPreferences"
            :local-notifications-available="localNotificationsAvailable"
            @save="savePreferences"
          />
          <p v-if="reminderWarning" class="message warning-message" role="status">
            Android a planifié le rappel avec une heure approximative, car l’accès aux alarmes exactes n’est pas
            accordé.
          </p>
        </section>

        <section class="page-section push-section">
          <div class="section-heading">
            <h1>Notifications push Android</h1>
            <p>
              L’application peut enregistrer le token FCM de cet appareil. L’envoi push n’est pas activé : il nécessite
              une configuration Firebase Android et un backend sécurisé.
            </p>
          </div>
          <ion-button v-if="isAndroid" :disabled="pushLoading" @click="pushRegistered ? disablePush() : enablePush()">
            <ion-spinner v-if="pushLoading" name="crescent" />
            <span v-else>{{ pushRegistered ? 'Désactiver sur cet appareil' : 'Activer sur cet appareil' }}</span>
          </ion-button>
          <p v-else class="hint">L’inscription push est préparée pour Android uniquement.</p>
          <p v-if="pushError" class="message error-message" role="alert">{{ pushError }}</p>
          <p v-if="pushStatus" class="message success-message" role="status">{{ pushStatus }}</p>
          <p v-if="lastPushMessage" class="message" role="status">{{ lastPushMessage }}</p>
        </section>

        <section class="page-section">
          <div class="section-heading notification-heading">
            <div>
              <h1>Centre de notifications</h1>
              <p>
                {{ unreadCount }} notification{{ unreadCount === 1 ? '' : 's' }} non lue{{
                  unreadCount === 1 ? '' : 's'
                }}
              </p>
            </div>
          </div>
          <NotificationList
            :notifications="notifications"
            :loading="loadingNotifications"
            :busy-id="busyNotificationId"
            @mark-read="markRead"
            @delete="removeNotification"
          />
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { Capacitor } from '@capacitor/core';
import { IonBadge, IonButton, IonContent, IonHeader, IonPage, IonSpinner, IonTitle, IonToolbar } from '@ionic/vue';
import { computed, ref, watch } from 'vue';

import NotificationList from '@/components/notifications/NotificationList.vue';
import NotificationSettings from '@/components/notifications/NotificationSettings.vue';
import { useAuth } from '@/composables/auth/useAuth';
import {
  deleteNotification,
  deletePushDeviceToken,
  getNotificationPreferences,
  hasPushDeviceToken,
  markNotificationAsRead,
  saveNotificationPreferences,
  savePushDeviceToken,
  subscribeToNotifications,
} from '@/infrastructure/notifications/notificationService';
import {
  cancelDailyJournalReminder,
  registerPushNotifications,
  scheduleDailyJournalReminder,
  unregisterPushNotifications,
} from '@/infrastructure/notifications/pushNotificationService';
import type { NotificationPreferences, UserNotification } from '@/types/notification.types';

const { user } = useAuth();
const notifications = ref<UserNotification[]>([]);
const preferences = ref<NotificationPreferences>({
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
});
const loadingPreferences = ref(true);
const loadingNotifications = ref(true);
const savingPreferences = ref(false);
const busyNotificationId = ref<string | null>(null);
const unreadCount = computed(() => notifications.value.filter((notification) => !notification.read).length);
const errorMessage = ref('');
const successMessage = ref('');
const reminderWarning = ref(false);
const isAndroid = computed(() => Capacitor.getPlatform() === 'android');
const localNotificationsAvailable = computed(() => Capacitor.isNativePlatform());
const pushLoading = ref(false);
const pushRegistered = ref(false);
const pushError = ref('');
const pushStatus = ref('');
const lastPushMessage = ref('');

function errorText(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (message === 'firebase/not-configured') {
    return 'Firebase n’est pas configuré.';
  }
  if (message === 'notifications/permission-denied') {
    return 'Permission de notification refusée. Autorisez-la dans les paramètres de l’appareil.';
  }
  if (message === 'notifications/native-platform-required') {
    return 'Cette action nécessite l’application native.';
  }
  if (message === 'notifications/android-platform-required') {
    return 'L’inscription push est disponible uniquement sur Android.';
  }
  if (message === 'notifications/invalid-reminder-time') {
    return 'Choisissez une heure de rappel valide.';
  }
  if (message === 'notifications/preferences-invalid') {
    return 'Les préférences de notification enregistrées sont invalides.';
  }
  if (message === 'notifications/invalid-push-token') {
    return 'Firebase a renvoyé un token push invalide.';
  }
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  return code ? `Opération impossible (${code}).` : 'Une erreur est survenue. Vérifiez la connexion puis réessayez.';
}

watch(
  () => user.value?.uid,
  (uid, _previousUid, onCleanup) => {
    notifications.value = [];
    errorMessage.value = '';
    successMessage.value = '';
    loadingNotifications.value = Boolean(uid);
    loadingPreferences.value = Boolean(uid);
    pushRegistered.value = false;
    pushError.value = '';

    if (!uid) {
      return;
    }

    try {
      const unsubscribe = subscribeToNotifications(
        uid,
        (records) => {
          notifications.value = records;
          loadingNotifications.value = false;
        },
        (error) => {
          errorMessage.value = errorText(error);
          loadingNotifications.value = false;
        },
      );
      onCleanup(unsubscribe);
    } catch (error) {
      errorMessage.value = errorText(error);
      loadingNotifications.value = false;
    }

    void getNotificationPreferences(uid)
      .then((loadedPreferences) => {
        if (user.value?.uid === uid) {
          preferences.value = loadedPreferences;
        }
      })
      .catch((error: unknown) => {
        if (user.value?.uid === uid) {
          errorMessage.value = errorText(error);
        }
      })
      .finally(() => {
        if (user.value?.uid === uid) {
          loadingPreferences.value = false;
        }
      });

    if (Capacitor.getPlatform() === 'android') {
      void hasPushDeviceToken(uid)
        .then((registered) => {
          if (user.value?.uid === uid) {
            pushRegistered.value = registered;
            if (registered) {
              void enablePush();
            }
          }
        })
        .catch((error: unknown) => {
          if (user.value?.uid === uid) {
            pushError.value = errorText(error);
          }
        });
    }
  },
  { immediate: true },
);

async function savePreferences(nextPreferences: NotificationPreferences): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || savingPreferences.value) {
    return;
  }

  const previousPreferences = { ...preferences.value };
  let localScheduleChanged = false;
  savingPreferences.value = true;
  errorMessage.value = '';
  successMessage.value = '';
  reminderWarning.value = false;

  try {
    if (localNotificationsAvailable.value) {
      if (nextPreferences.dailyReminderEnabled) {
        reminderWarning.value = await scheduleDailyJournalReminder(
          nextPreferences.dailyReminderHour,
          nextPreferences.dailyReminderMinute,
        );
      } else {
        await cancelDailyJournalReminder();
      }
      localScheduleChanged = true;
    } else if (
      nextPreferences.dailyReminderEnabled !== previousPreferences.dailyReminderEnabled ||
      nextPreferences.dailyReminderHour !== previousPreferences.dailyReminderHour ||
      nextPreferences.dailyReminderMinute !== previousPreferences.dailyReminderMinute
    ) {
      throw new Error('notifications/native-platform-required');
    }

    await saveNotificationPreferences(uid, nextPreferences);
    preferences.value = { ...nextPreferences };
    successMessage.value = 'Préférences enregistrées.';
  } catch (error) {
    if (localScheduleChanged) {
      try {
        if (previousPreferences.dailyReminderEnabled) {
          await scheduleDailyJournalReminder(
            previousPreferences.dailyReminderHour,
            previousPreferences.dailyReminderMinute,
          );
        } else {
          await cancelDailyJournalReminder();
        }
      } catch (rollbackError) {
        errorMessage.value = `${errorText(error)} Le rappel local n’a pas pu être rétabli (${errorText(rollbackError)}).`;
        savingPreferences.value = false;
        return;
      }
    }
    errorMessage.value = errorText(error);
  } finally {
    savingPreferences.value = false;
  }
}

async function markRead(notificationId: string): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || busyNotificationId.value) {
    return;
  }

  busyNotificationId.value = notificationId;
  errorMessage.value = '';
  try {
    await markNotificationAsRead(uid, notificationId);
  } catch (error) {
    errorMessage.value = errorText(error);
  } finally {
    busyNotificationId.value = null;
  }
}

async function removeNotification(notificationId: string): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || busyNotificationId.value) {
    return;
  }

  busyNotificationId.value = notificationId;
  errorMessage.value = '';
  try {
    await deleteNotification(uid, notificationId);
  } catch (error) {
    errorMessage.value = errorText(error);
  } finally {
    busyNotificationId.value = null;
  }
}

async function enablePush(): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || !isAndroid.value || pushLoading.value) {
    return;
  }

  pushLoading.value = true;
  pushError.value = '';
  pushStatus.value = 'Demande d’inscription envoyée. En attente du token FCM…';
  try {
    await registerPushNotifications({
      onToken: (token) => {
        void savePushDeviceToken(uid, token)
          .then(() => {
            if (user.value?.uid === uid) {
              pushRegistered.value = true;
              pushStatus.value = 'Token FCM enregistré pour cet appareil.';
            }
          })
          .catch((error: unknown) => {
            if (user.value?.uid === uid) {
              pushError.value = errorText(error);
              pushStatus.value = '';
            }
          });
      },
      onReceived: (notification) => {
        lastPushMessage.value = notification.title
          ? `Push reçu : ${notification.title}`
          : 'Une notification push a été reçue.';
      },
      onAction: (action) => {
        lastPushMessage.value = action.notification.title
          ? `Notification ouverte : ${action.notification.title}`
          : 'Une notification push a été ouverte.';
      },
      onError: (error) => {
        pushError.value = errorText(error);
        pushStatus.value = '';
      },
    });
  } catch (error) {
    pushError.value = errorText(error);
    pushStatus.value = '';
  } finally {
    pushLoading.value = false;
  }
}

async function disablePush(): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || !pushRegistered.value || pushLoading.value) {
    return;
  }

  pushLoading.value = true;
  pushError.value = '';
  pushStatus.value = '';
  try {
    await deletePushDeviceToken(uid);
    await unregisterPushNotifications();
    pushRegistered.value = false;
    pushStatus.value = 'Inscription push supprimée de cet appareil.';
  } catch (error) {
    pushError.value = errorText(error);
  } finally {
    pushLoading.value = false;
  }
}
</script>

<style scoped>
.page-content {
  --background: #0b1120;
}

.page-container {
  display: grid;
  max-width: 760px;
  gap: 20px;
  margin: 0 auto;
  padding-bottom: 24px;
}

.page-section {
  display: grid;
  gap: 12px;
}

.section-heading h1 {
  margin: 0;
  color: #f8fafc;
  font-size: 1.15rem;
}

.section-heading p,
.hint {
  margin: 5px 0 0;
  color: #94a3b8;
  font-size: 0.82rem;
  line-height: 1.5;
}

.notification-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.message {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.45;
}

.error-message {
  color: #fca5a5;
}

.success-message {
  color: #86efac;
}

.warning-message {
  color: #fcd34d;
}

.push-section {
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.65);
}
</style>
