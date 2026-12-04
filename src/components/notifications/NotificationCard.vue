<template>
  <article class="notification-card" :class="{ unread: !notification.read }">
    <div class="notification-heading">
      <div>
        <p class="notification-type">{{ typeLabel }}</p>
        <h2>{{ notification.title }}</h2>
      </div>
      <ion-badge v-if="!notification.read" color="primary">Nouveau</ion-badge>
    </div>
    <p class="notification-message">{{ notification.message }}</p>
    <time :datetime="notification.createdAt.toDate().toISOString()">{{ formattedDate }}</time>
    <div class="notification-actions">
      <ion-button
        v-if="!notification.read"
        size="small"
        fill="clear"
        :disabled="busy"
        @click="$emit('mark-read', notification.id)"
      >
        Marquer comme lue
      </ion-button>
      <ion-button size="small" fill="clear" color="danger" :disabled="busy" @click="$emit('delete', notification.id)">
        Supprimer
      </ion-button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonBadge, IonButton } from '@ionic/vue';

import type { UserNotification } from '@/types/notification.types';

const props = defineProps<{
  notification: UserNotification;
  busy?: boolean;
}>();

defineEmits<{
  'mark-read': [id: string];
  delete: [id: string];
}>();

const formattedDate = computed(() =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(
    props.notification.createdAt.toDate(),
  ),
);
const typeLabel = computed(() => {
  if (props.notification.type === 'trade') {
    return 'Transaction';
  }
  if (props.notification.type === 'push') {
    return 'Push';
  }
  return 'Journal';
});
</script>

<style scoped>
.notification-card {
  padding: 14px;
  border: 1px solid var(--jt-border);
  border-radius: 14px;
  background: var(--jt-surface);
}

.notification-card.unread {
  border-color: rgba(56, 189, 248, 0.4);
}

.notification-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.notification-type,
.notification-message,
time {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.78rem;
}

h2 {
  margin: 4px 0 0;
  color: var(--jt-text-primary);
  font-size: 1rem;
}

.notification-message {
  margin-top: 10px;
  color: var(--jt-text-secondary);
  line-height: 1.5;
}

time {
  display: block;
  margin-top: 10px;
}

.notification-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 4px -8px -8px;
}
</style>
