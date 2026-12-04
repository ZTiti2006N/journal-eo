<template>
  <section class="notification-list" aria-live="polite">
    <ion-spinner v-if="loading" name="crescent" />
    <p v-else-if="notifications.length === 0" class="empty-state">Aucune notification pour le moment.</p>
    <NotificationCard
      v-for="notification in notifications"
      :key="notification.id"
      :notification="notification"
      :busy="busyId === notification.id"
      @mark-read="$emit('mark-read', $event)"
      @delete="$emit('delete', $event)"
    />
  </section>
</template>

<script setup lang="ts">
import { IonSpinner } from '@ionic/vue';

import NotificationCard from '@/components/notifications/NotificationCard.vue';
import type { UserNotification } from '@/types/notification.types';

defineProps<{
  notifications: UserNotification[];
  loading: boolean;
  busyId: string | null;
}>();

defineEmits<{
  'mark-read': [id: string];
  delete: [id: string];
}>();
</script>

<style scoped>
.notification-list {
  display: grid;
  gap: 10px;
  justify-items: stretch;
}

.notification-list > ion-spinner {
  justify-self: center;
  margin: 20px 0;
}

.empty-state {
  margin: 0;
  padding: 18px;
  border: 1px solid var(--jt-border);
  border-radius: 12px;
  color: var(--jt-text-secondary);
  text-align: center;
}
</style>
