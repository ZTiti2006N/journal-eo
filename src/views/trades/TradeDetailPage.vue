<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/trades" />
        </ion-buttons>
        <ion-title>{{ trade?.symbol ?? 'Détail du trade' }}</ion-title>
        <ion-buttons v-if="trade" slot="end">
          <ion-button :router-link="`/trades/${trade.id}/edit`">Modifier</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <div v-if="loading" class="state-box">
          <ion-spinner name="crescent" />
        </div>

        <div v-else-if="errorMessage" class="state-box error-box" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button router-link="/trades" size="small">Retour aux trades</ion-button>
        </div>

        <template v-else-if="trade">
          <section class="detail-card">
            <div class="detail-header">
              <div class="title-row">
                <h1>{{ trade.symbol }}</h1>
                <span class="direction-badge" :class="trade.type.toLowerCase()">{{ trade.type }}</span>
                <TradeResultBadge :result="trade.result" />
              </div>
              <p class="profit-value" :class="profitClass">
                {{ trade.result === 'OPEN' ? 'Position ouverte' : `${trade.profit >= 0 ? '+' : ''}${trade.profit} USD` }}
              </p>
            </div>

            <div class="specs-grid">
              <div><span>Entrée</span><strong>{{ trade.entryPrice }}</strong></div>
              <div><span>Sortie</span><strong>{{ trade.exitPrice ?? '—' }}</strong></div>
              <div><span>Stop Loss</span><strong>{{ trade.stopLoss ?? '—' }}</strong></div>
              <div><span>Take Profit</span><strong>{{ trade.takeProfit ?? '—' }}</strong></div>
              <div><span>Lots</span><strong>{{ trade.lotSize }}</strong></div>
              <div><span>Stratégie</span><strong>{{ trade.strategy || '—' }}</strong></div>
            </div>
          </section>

          <section v-if="trade.result === 'OPEN'" class="detail-card">
            <h2>Clôturer la transaction</h2>
            <div class="close-grid">
              <label class="field">
                <span>Prix de sortie</span>
                <input v-model="closeExitPrice" type="number" step="any" placeholder="Facultatif" />
              </label>
              <label class="field">
                <span>Résultat *</span>
                <select v-model="closeResult">
                  <option value="WIN">Gagnant (WIN)</option>
                  <option value="LOSS">Perdant (LOSS)</option>
                  <option value="BREAK_EVEN">Break-even</option>
                </select>
              </label>
              <label class="field">
                <span>Profit / Perte *</span>
                <input v-model="closeProfit" type="number" step="any" placeholder="0.00" />
              </label>
            </div>
            <p v-if="closeError" class="error-text">{{ closeError }}</p>
            <ion-button expand="block" :disabled="closing" @click="handleCloseTrade">
              <ion-spinner v-if="closing" name="crescent" />
              <span v-else>Clôturer le trade</span>
            </ion-button>
          </section>

          <section class="detail-card">
            <h2>Notes</h2>
            <p class="note-text">{{ trade.note || 'Aucune note enregistrée.' }}</p>
          </section>

          <section class="detail-card">
            <h2>Captures</h2>
            <TradeImageGallery :images="trade.imageUrls" />
          </section>

          <ion-button expand="block" color="danger" fill="outline" @click="showDeleteModal = true">
            Supprimer la transaction
          </ion-button>
        </template>
      </div>

      <TradeConfirmationModal
        :is-open="showDeleteModal"
        :loading="deleting"
        @cancel="showDeleteModal = false"
        @confirm="handleDelete"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import TradeConfirmationModal from '@/components/trades/TradeConfirmationModal.vue';
import TradeImageGallery from '@/components/trades/TradeImageGallery.vue';
import TradeResultBadge from '@/components/trades/TradeResultBadge.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { closeTrade, deleteTrade, getTradeById } from '@/services/trades/tradeService';
import type { TradeRecord, TradeResult } from '@/types/trades/trade.types';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const tradeId = String(route.params.id ?? '');
const trade = ref<TradeRecord | null>(null);
const loading = ref(false);
const errorMessage = ref('');

const closeExitPrice = ref('');
const closeProfit = ref('0');
const closeResult = ref<Exclude<TradeResult, 'OPEN'>>('WIN');
const closeError = ref('');
const closing = ref(false);

const showDeleteModal = ref(false);
const deleting = ref(false);

const profitClass = computed(() => {
  if (!trade.value || trade.value.result === 'OPEN') {
    return 'neutral';
  }
  return trade.value.profit >= 0 ? 'positive' : 'negative';
});

async function loadTrade() {
  const uid = user.value?.uid;
  if (!uid || !tradeId) {
    errorMessage.value = 'Transaction introuvable.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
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
}

async function handleCloseTrade() {
  const uid = user.value?.uid;
  if (!uid || !trade.value) {
    return;
  }

  closeError.value = '';
  const parsedProfit = Number(closeProfit.value);
  if (Number.isNaN(parsedProfit)) {
    closeError.value = 'Veuillez saisir un profit valide.';
    return;
  }

  const parsedExit = closeExitPrice.value.trim() ? Number(closeExitPrice.value) : null;
  if (parsedExit !== null && (Number.isNaN(parsedExit) || parsedExit <= 0)) {
    closeError.value = 'Le prix de sortie doit être positif.';
    return;
  }

  closing.value = true;
  try {
    await closeTrade(uid, trade.value.id, {
      exitPrice: parsedExit,
      profit: parsedProfit,
      result: closeResult.value,
    });
    await loadTrade();
  } catch {
    closeError.value = 'Impossible de clôturer la transaction.';
  } finally {
    closing.value = false;
  }
}

async function handleDelete() {
  const uid = user.value?.uid;
  if (!uid || !trade.value) {
    return;
  }

  deleting.value = true;
  try {
    await deleteTrade(uid, trade.value.id);
    showDeleteModal.value = false;
    await router.replace('/trades');
  } catch {
    errorMessage.value = 'Impossible de supprimer la transaction.';
    showDeleteModal.value = false;
  } finally {
    deleting.value = false;
  }
}

onMounted(() => {
  void loadTrade();
});
</script>

<style scoped>
.page-content {
  --background: #0b1120;
}

.page-container {
  max-width: 760px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 24px;
}

.detail-card {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 16px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title-row h1 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 800;
  color: #f8fafc;
}

.direction-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
}

.direction-badge.buy {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.direction-badge.sell {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.profit-value {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
}

.profit-value.positive {
  color: #22c55e;
}

.profit-value.negative {
  color: #ef4444;
}

.profit-value.neutral {
  color: #38bdf8;
}

.specs-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 520px) {
  .specs-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.specs-grid div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.specs-grid span {
  font-size: 0.76rem;
  color: #94a3b8;
}

.specs-grid strong {
  color: #f8fafc;
  font-size: 0.94rem;
}

.detail-card h2 {
  margin: 0 0 10px;
  font-size: 1rem;
  color: #f8fafc;
}

.note-text {
  margin: 0;
  color: #cbd5e1;
  white-space: pre-line;
  font-size: 0.9rem;
}

.close-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 12px;
}

@media (max-width: 560px) {
  .close-grid {
    grid-template-columns: 1fr;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  font-size: 0.8rem;
  color: #94a3b8;
}

.field input,
.field select {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  color: #f8fafc;
  padding: 9px 10px;
}

.state-box {
  text-align: center;
  padding: 24px;
  color: #94a3b8;
}

.error-box,
.error-text {
  color: var(--ion-color-danger);
}
</style>
