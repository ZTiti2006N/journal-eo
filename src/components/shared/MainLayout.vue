<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="dashboard" href="/dashboard">
          <ion-icon :icon="gridOutline" />
          <ion-label>Accueil</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="trades" href="/trades">
          <ion-icon :icon="swapHorizontalOutline" />
          <ion-label>Trades</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="statistics" href="/statistics">
          <ion-icon :icon="statsChartOutline" />
          <ion-label>Stats</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="notifications" href="/notifications">
          <ion-icon :icon="notificationsOutline" />
          <ion-label>Alertes</ion-label>
          <ion-badge v-if="notificationCountError" color="danger" aria-label="Erreur de chargement des notifications">
            !
          </ion-badge>
          <ion-badge v-else-if="unreadCount > 0" color="danger" :aria-label="`${unreadCount} non lue(s)`">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </ion-badge>
        </ion-tab-button>
        <ion-tab-button tab="profile" href="/profile">
          <ion-icon :icon="personOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBadge, IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import {
  notificationsOutline,
  gridOutline,
  personOutline,
  statsChartOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { onBeforeUnmount, ref, watch } from 'vue';

import { useAuth } from '@/composables/auth/useAuth';
import { subscribeToUnreadNotificationCount } from '@/infrastructure/notifications/notificationService';

const { user } = useAuth();
const unreadCount = ref(0);
const notificationCountError = ref(false);
let unsubscribeNotifications: (() => void) | null = null;

watch(
  () => user.value?.uid,
  (uid) => {
    unsubscribeNotifications?.();
    unsubscribeNotifications = null;
    unreadCount.value = 0;
    notificationCountError.value = false;
    if (!uid) {
      return;
    }

    try {
      unsubscribeNotifications = subscribeToUnreadNotificationCount(
        uid,
        (count) => {
          unreadCount.value = count;
        },
        () => {
          notificationCountError.value = true;
        },
      );
    } catch {
      notificationCountError.value = true;
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => unsubscribeNotifications?.());
</script>
