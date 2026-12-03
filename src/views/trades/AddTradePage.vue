<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/trades" />
        </ion-buttons>
        <ion-title>Nouvelle transaction</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <p v-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
        <TradeForm :loading="loading" submit-label="Créer la transaction" @submit="handleCreate" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { useRouter } from 'vue-router';

import TradeForm from '@/components/trades/TradeForm.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { createTrade } from '@/services/trades/tradeService';
import type { TradeInput } from '@/types/trades/trade.types';

const router = useRouter();
const { user } = useAuth();
const loading = ref(false);
const errorMessage = ref('');

async function handleCreate(payload: TradeInput) {
  if (loading.value) {
    return;
  }

  const uid = user.value?.uid;
  if (!uid) {
    errorMessage.value = 'Utilisateur non authentifié.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const id = await createTrade(uid, payload);
    await router.replace(`/trades/${id}`);
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    errorMessage.value = code
      ? `Impossible d'enregistrer la transaction (${code}).`
      : "Impossible d'enregistrer la transaction.";
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.page-content {
  --background: #0b1120;
}

.page-container {
  max-width: 720px;
  margin: 0 auto;
}

.error-text {
  color: var(--ion-color-danger);
  margin-bottom: 12px;
}
</style>
