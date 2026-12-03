<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Mes transactions</ion-title>
        <ion-buttons slot="end">
          <ion-button router-link="/trades/new">+ Ajouter</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding trades-content">
      <div class="trades-container">
        <div v-if="loading && trades.length === 0" class="state-box">
          <ion-spinner name="crescent" />
          <p>Chargement des transactions...</p>
        </div>

        <div v-else-if="errorMessage" class="state-box error-box" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button size="small" @click="loadTrades">Réessayer</ion-button>
        </div>

        <div v-else-if="trades.length === 0" class="state-box">
          <h2>Aucune transaction</h2>
          <p>Ajoutez votre premier trade pour commencer votre journal.</p>
          <ion-button router-link="/trades/new" expand="block">Ajouter une transaction</ion-button>
        </div>

        <div v-else class="trades-list">
          <TradeCard v-for="trade in trades" :key="trade.id" :trade="trade" @select="openTrade" />
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { useRouter } from 'vue-router';

import TradeCard from '@/components/trades/TradeCard.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { getUserTrades } from '@/services/trades/tradeService';
import type { TradeRecord } from '@/types/trades/trade.types';

const router = useRouter();
const { user } = useAuth();

const trades = ref<TradeRecord[]>([]);
const loading = ref(false);
const errorMessage = ref('');

async function loadTrades() {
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
    trades.value = await getUserTrades(uid);
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    errorMessage.value = code
      ? `Impossible de charger vos transactions (${code}).`
      : 'Impossible de charger vos transactions.';
  } finally {
    loading.value = false;
  }
}

function openTrade(id: string) {
  router.push(`/trades/${id}`);
}

onIonViewWillEnter(() => {
  void loadTrades();
});
</script>

<style scoped>
.trades-content {
  --background: #0b1120;
}

.trades-container {
  max-width: 900px;
  margin: 0 auto;
}

.trades-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.state-box {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  text-align: center;
  color: #94a3b8;
}

.state-box h2 {
  margin: 0 0 6px;
  color: #f8fafc;
}

.error-box {
  color: var(--ion-color-danger);
}
</style>
