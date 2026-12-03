<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/trades/${tradeId}`" />
        </ion-buttons>
        <ion-title>Modifier la transaction</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <div v-if="loading && !trade" class="state-box">
          <ion-spinner name="crescent" />
        </div>
        <p v-else-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
        <TradeForm
          v-else-if="trade"
          :initial-trade="trade"
          :loading="saving"
          submit-label="Mettre à jour"
          @submit="handleUpdate"
        />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import TradeForm from '@/components/trades/TradeForm.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { getTradeById, updateTrade } from '@/services/trades/tradeService';
import type { TradeInput, TradeRecord } from '@/types/trades/trade.types';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const tradeId = String(route.params.id ?? '');
const trade = ref<TradeRecord | null>(null);
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');

onMounted(async () => {
  const uid = user.value?.uid;
  if (!uid || !tradeId) {
    errorMessage.value = 'Transaction introuvable.';
    return;
  }

  loading.value = true;
  try {
    trade.value = await getTradeById(uid, tradeId);
    if (!trade.value) {
      errorMessage.value = 'Transaction introuvable.';
    }
  } catch {
    errorMessage.value = 'Impossible de charger la transaction.';
  } finally {
    loading.value = false;
  }
});

async function handleUpdate(payload: TradeInput) {
  const uid = user.value?.uid;
  if (!uid || !tradeId) {
    return;
  }

  saving.value = true;
  errorMessage.value = '';
  try {
    await updateTrade(uid, tradeId, payload);
    await router.replace(`/trades/${tradeId}`);
  } catch {
    errorMessage.value = 'Impossible de mettre à jour la transaction.';
  } finally {
    saving.value = false;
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

.state-box {
  text-align: center;
  padding: 24px;
}

.error-text {
  color: var(--ion-color-danger);
}
</style>
