<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <AppBottomNavigation />
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonPage, IonRouterOutlet, IonTabs } from '@ionic/vue';
import { computed, onBeforeUnmount, provide, ref, watch } from 'vue';

import { useAuth } from '@/composables/auth/useAuth';
import { subscribeToUnreadNotificationCount } from '@/infrastructure/notifications/notificationService';
import AppBottomNavigation from '@/components/shared/AppBottomNavigation.vue';
import { navigationStatusKey } from '@/components/shared/navigationStatus';

const { user } = useAuth();
const unreadCount = ref(0);
const notificationCountError = ref(false);
let unsubscribeNotifications: (() => void) | null = null;

provide(navigationStatusKey, {
  unreadCount: computed(() => unreadCount.value),
  notificationCountError: computed(() => notificationCountError.value),
});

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
