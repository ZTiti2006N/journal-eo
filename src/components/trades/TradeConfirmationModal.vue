<template>
  <ion-modal :is-open="isOpen" @didDismiss="emit('cancel')">
    <div class="modal-box">
      <h2>{{ title }}</h2>
      <p>{{ message }}</p>
      <div class="modal-actions">
        <ion-button fill="outline" color="medium" :disabled="loading" @click="emit('cancel')"> Annuler </ion-button>
        <ion-button color="danger" :disabled="loading" @click="emit('confirm')">
          <ion-spinner v-if="loading" name="crescent" />
          <span v-else>{{ confirmLabel }}</span>
        </ion-button>
      </div>
    </div>
  </ion-modal>
</template>

<script setup lang="ts">
import { IonButton, IonModal, IonSpinner } from '@ionic/vue';

withDefaults(
  defineProps<{
    isOpen: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    loading?: boolean;
  }>(),
  {
    title: 'Supprimer la transaction',
    message: 'Cette action est irréversible. Voulez-vous vraiment supprimer ce trade ?',
    confirmLabel: 'Supprimer',
    loading: false,
  },
);

const emit = defineEmits<{
  confirm: [];
  cancel: [];
}>();
</script>

<style scoped>
.modal-box {
  background: var(--jt-surface);
  color: var(--jt-text-primary);
  padding: 24px;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
}

.modal-box h2 {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
}

.modal-box p {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.92rem;
  line-height: 1.45;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
</style>
