<template>
  <form class="settings-card" @submit.prevent="save">
    <div class="setting-row">
      <div>
        <h2>Rappel quotidien</h2>
        <p>Recevez un rappel local pour compléter votre journal.</p>
      </div>
      <ion-toggle
        v-model="reminderEnabled"
        aria-label="Activer le rappel quotidien"
        :disabled="saving || !localNotificationsAvailable"
      />
    </div>

    <label class="time-field">
      <span>Heure du rappel</span>
      <input v-model="reminderTime" type="time" required :disabled="saving || !localNotificationsAvailable" />
    </label>

    <p v-if="!localNotificationsAvailable" class="hint">
      Les rappels locaux sont disponibles dans l’application native, pas dans le navigateur.
    </p>
    <ion-button expand="block" type="submit" :disabled="saving">
      {{ saving ? 'Enregistrement…' : 'Enregistrer les préférences' }}
    </ion-button>
  </form>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { IonButton, IonToggle } from '@ionic/vue';

import type { NotificationPreferences } from '@/types/notification.types';

const props = defineProps<{
  preferences: NotificationPreferences;
  saving: boolean;
  localNotificationsAvailable: boolean;
}>();

const emit = defineEmits<{
  save: [preferences: NotificationPreferences];
}>();

const reminderEnabled = ref(false);
const reminderTime = ref('20:00');

watch(
  () => props.preferences,
  (preferences) => {
    reminderEnabled.value = preferences.dailyReminderEnabled;
    reminderTime.value = `${String(preferences.dailyReminderHour).padStart(2, '0')}:${String(preferences.dailyReminderMinute).padStart(2, '0')}`;
  },
  { immediate: true, deep: true },
);

function save(): void {
  const [hourPart, minutePart] = reminderTime.value.split(':');
  const hour = Number(hourPart);
  const minute = Number(minutePart);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    return;
  }

  emit('save', {
    dailyReminderEnabled: reminderEnabled.value,
    dailyReminderHour: hour,
    dailyReminderMinute: minute,
  });
}
</script>

<style scoped>
.settings-card {
  display: grid;
  gap: 16px;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background: rgba(15, 23, 42, 0.85);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

h2 {
  margin: 0;
  color: #f8fafc;
  font-size: 1rem;
}

.setting-row p,
.hint {
  margin: 5px 0 0;
  color: #94a3b8;
  font-size: 0.8rem;
  line-height: 1.45;
}

.time-field {
  display: grid;
  gap: 7px;
  color: #cbd5e1;
  font-size: 0.84rem;
}

.time-field input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  color: #f8fafc;
  color-scheme: dark;
}

.time-field input:disabled {
  opacity: 0.55;
}
</style>
