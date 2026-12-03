<template>
  <ion-header class="app-header">
    <ion-toolbar class="app-toolbar">
      <ion-buttons v-if="$slots.start" slot="start">
        <slot name="start" />
      </ion-buttons>
      <ion-title v-if="title">{{ title }}</ion-title>
      <ion-buttons slot="end">
        <slot name="actions" />
        <ion-button
          class="theme-toggle-action"
          :aria-label="theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'"
          @click="toggleTheme"
        >
          <ion-icon :icon="theme === 'dark' ? sunnyOutline : moonOutline" aria-hidden="true" />
        </ion-button>
        <ion-button
          v-if="showNotifications"
          class="notification-action"
          router-link="/notifications"
          :aria-label="notificationLabel"
        >
          <ion-icon :icon="notificationsOutline" aria-hidden="true" />
          <ion-badge v-if="notificationCountError" class="notification-count" color="danger">!</ion-badge>
          <ion-badge v-else-if="unreadCount > 0" class="notification-count" color="primary">
            {{ unreadCount > 99 ? '99+' : unreadCount }}
          </ion-badge>
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  </ion-header>
</template>

<script setup lang="ts">
import { IonBadge, IonButton, IonButtons, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/vue';
import { moonOutline, notificationsOutline, sunnyOutline } from 'ionicons/icons';
import { computed, inject } from 'vue';

import { navigationStatusKey } from '@/components/shared/navigationStatus';
import { useTheme } from '@/composables/useTheme';

withDefaults(
  defineProps<{
    title?: string;
    showNotifications?: boolean;
  }>(),
  { title: '', showNotifications: true },
);

const { theme, toggleTheme } = useTheme();
const navigationStatus = inject(navigationStatusKey);
if (!navigationStatus) {
  throw new Error('navigation/status-not-provided');
}

const unreadCount = navigationStatus.unreadCount;
const notificationCountError = navigationStatus.notificationCountError;
const notificationLabel = computed(() => {
  if (notificationCountError.value) {
    return 'Ouvrir les notifications — compteur indisponible';
  }
  if (unreadCount.value > 0) {
    return `Ouvrir les notifications — ${unreadCount.value} non lue(s)`;
  }
  return 'Ouvrir les notifications';
});
</script>

<style scoped>
.app-header {
  box-shadow: none;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.app-toolbar {
  --background: rgba(11, 14, 20, 0.88);
  --color: var(--jt-text-primary);
  --border-color: var(--jt-border);
  --min-height: 56px;
  border-bottom: 1px solid var(--jt-border);
}

ion-title {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.notification-action {
  position: relative;
  min-width: 44px;
  min-height: 44px;
  --color: var(--jt-text-secondary);
}

.notification-count {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 17px;
  min-height: 17px;
  padding: 2px 4px;
  border: 2px solid var(--jt-background);
  border-radius: 999px;
  font-size: 0.62rem;
  line-height: 1;
}
</style>
