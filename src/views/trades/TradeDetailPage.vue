<template>
  <ion-page>
    <AppHeader :title="trade?.symbol ?? 'Détail du trade'">
      <template #start>
        <ion-back-button :default-href="accountPath('trades')" />
      </template>
      <template v-if="trade" #actions>
        <ion-button :router-link="accountPath(`trades/${trade.id}/edit`)">Modifier</ion-button>
      </template>
    </AppHeader>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <div v-if="loading" class="state-box">
          <ion-spinner name="crescent" />
        </div>

        <div v-else-if="errorMessage" class="state-box error-box" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button :router-link="accountPath('trades')" size="small">Retour aux trades</ion-button>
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
                {{
                  trade.result === 'OPEN'
                    ? 'Position ouverte'
                    : `${trade.profit >= 0 ? '+' : ''}${formatMoney(trade.profit)}`
                }}
              </p>
            </div>

            <div class="specs-grid">
              <div>
                <span>Entrée</span><strong>{{ trade.entryPrice }}</strong>
              </div>
              <div>
                <span>Sortie</span><strong>{{ trade.exitPrice ?? '—' }}</strong>
              </div>
              <div>
                <span>Stop Loss</span><strong>{{ trade.stopLoss ?? '—' }}</strong>
              </div>
              <div>
                <span>Take Profit</span><strong>{{ trade.takeProfit ?? '—' }}</strong>
              </div>
              <div>
                <span>Lots</span><strong>{{ trade.lotSize }}</strong>
              </div>
              <div>
                <span>Stratégie</span><strong>{{ trade.strategy || '—' }}</strong>
              </div>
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
                <span>Profit / Perte ({{ currency }}) *</span>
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
            <p v-if="imageError" class="error-text" role="alert">{{ imageError }}</p>
            <TradeImageGallery
              :images="tradeImages"
              :editable="true"
              :deleting-url="removingImageUrl"
              :deleting-all="deletingAllImages"
              @remove="handleRemoveImage"
              @remove-all="handleRemoveAllImages"
            />
          </section>

          <ion-button expand="block" color="danger" fill="outline" @click="openDeleteModal">
            Supprimer la transaction
          </ion-button>
        </template>
      </div>

      <TradeConfirmationModal
        :is-open="showDeleteModal"
        :loading="deleting"
        :message="deleteError || deleteConfirmationMessage"
        @cancel="showDeleteModal = false"
        @confirm="handleDelete"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonBackButton, IonButton, IonContent, IonPage, IonSpinner } from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import TradeConfirmationModal from '@/components/trades/TradeConfirmationModal.vue';
import TradeImageGallery from '@/components/trades/TradeImageGallery.vue';
import TradeResultBadge from '@/components/trades/TradeResultBadge.vue';
import { useAuth } from '@/composables/auth/useAuth';
import {
  closeTrade,
  deleteTrade,
  getTradeById,
  getTradeImages,
  updateTradeImages,
} from '@/services/trades/tradeService';
import { isValidTradeOutcomeProfit } from '@/services/trades/tradeValidation';
import { getTradingAccount } from '@/services/tradingAccountService';
import type { TradeRecord, TradeResult } from '@/types/trades/trade.types';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const tradeId = computed(() => String(route.params.id ?? ''));
const accountId = computed(() => String(route.params.accountId ?? ''));
const trade = ref<TradeRecord | null>(null);
const currency = ref('USD');
const loading = ref(false);
const errorMessage = ref('');

const closeExitPrice = ref('');
const closeProfit = ref('0');
const closeResult = ref<Exclude<TradeResult, 'OPEN'>>('WIN');
const closeError = ref('');
const closing = ref(false);
const imageError = ref('');
const removingImageUrl = ref<string | null>(null);
const deletingAllImages = ref(false);

const showDeleteModal = ref(false);
const deleting = ref(false);
const deleteError = ref('');

const tradeImages = computed(() => (trade.value ? getTradeImages(trade.value) : []));
const deleteConfirmationMessage = computed(() =>
  tradeImages.value.length
    ? 'Le trade et ses références seront supprimés. Les fichiers déjà envoyés resteront dans Cloudinary.'
    : 'Cette action est irréversible. Voulez-vous vraiment supprimer ce trade ?',
);

function openDeleteModal(): void {
  deleteError.value = '';
  showDeleteModal.value = true;
}

const profitClass = computed(() => {
  if (!trade.value || trade.value.result === 'OPEN') {
    return 'neutral';
  }
  return trade.value.profit >= 0 ? 'positive' : 'negative';
});

async function loadTrade() {
  const uid = user.value?.uid;
  if (!uid || !tradeId.value || !accountId.value) {
    trade.value = null;
    errorMessage.value = 'Transaction introuvable.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const [account, loadedTrade] = await Promise.all([
      getTradingAccount(uid, accountId.value),
      getTradeById(uid, accountId.value, tradeId.value),
    ]);
    if (!account || !loadedTrade) {
      trade.value = null;
      errorMessage.value = 'Transaction introuvable.';
    } else {
      currency.value = account.currency;
      trade.value = loadedTrade;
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
  if (!isValidTradeOutcomeProfit(closeResult.value, parsedProfit)) {
    closeError.value = 'Le profit doit être positif pour un gain, négatif pour une perte et nul pour un break-even.';
    return;
  }

  const parsedExit = closeExitPrice.value.trim() ? Number(closeExitPrice.value) : null;
  if (parsedExit !== null && (!Number.isFinite(parsedExit) || parsedExit <= 0)) {
    closeError.value = 'Le prix de sortie doit être positif.';
    return;
  }

  closing.value = true;
  try {
    await closeTrade(uid, accountId.value, trade.value.id, {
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

async function handleRemoveImage(secureUrl: string) {
  const uid = user.value?.uid;
  const currentTrade = trade.value;
  if (
    !uid ||
    !currentTrade ||
    removingImageUrl.value !== null ||
    !getTradeImages(currentTrade).some((image) => image.secureUrl === secureUrl)
  ) {
    return;
  }

  imageError.value = '';
  removingImageUrl.value = secureUrl;
  try {
    const remainingImages = getTradeImages(currentTrade).filter((image) => image.secureUrl !== secureUrl);
    await updateTradeImages(uid, accountId.value, currentTrade.id, remainingImages);
    await loadTrade();
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    imageError.value = code
      ? `Impossible de retirer cette capture du trade (${code}).`
      : 'Impossible de retirer cette capture du trade.';
  } finally {
    removingImageUrl.value = null;
  }
}

async function handleRemoveAllImages() {
  const uid = user.value?.uid;
  const currentTrade = trade.value;
  if (!uid || !currentTrade || deletingAllImages.value) {
    return;
  }

  imageError.value = '';
  deletingAllImages.value = true;
  try {
    await updateTradeImages(uid, accountId.value, currentTrade.id, []);
    await loadTrade();
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    imageError.value = code
      ? `Impossible de retirer les références des captures (${code}).`
      : 'Impossible de retirer les références des captures.';
  } finally {
    deletingAllImages.value = false;
  }
}

async function handleDelete() {
  const uid = user.value?.uid;
  if (!uid || !trade.value) {
    return;
  }

  if (deleting.value) {
    return;
  }
  deleting.value = true;
  deleteError.value = '';
  try {
    await deleteTrade(uid, accountId.value, trade.value.id);
    showDeleteModal.value = false;
    await router.replace(accountPath('trades'));
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    deleteError.value = code ? `Impossible de supprimer le trade (${code}).` : 'Impossible de supprimer le trade.';
  } finally {
    deleting.value = false;
  }
}

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${path}`;
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency.value,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

watch([tradeId, accountId], () => void loadTrade(), { immediate: true });
</script>

<style scoped>
.page-content {
  --background: var(--jt-background);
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
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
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
  color: var(--jt-text-primary);
}

.direction-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
}

.direction-badge.buy {
  background: var(--jt-profit-soft);
  color: var(--jt-profit);
}

.direction-badge.sell {
  background: var(--jt-loss-soft);
  color: var(--jt-loss);
}

.profit-value {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
}

.profit-value.positive {
  color: var(--jt-profit);
}

.profit-value.negative {
  color: var(--jt-loss);
}

.profit-value.neutral {
  color: var(--jt-accent);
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
  color: var(--jt-text-secondary);
}

.specs-grid strong {
  color: var(--jt-text-primary);
  font-size: 0.94rem;
}

.detail-card h2 {
  margin: 0 0 10px;
  font-size: 1rem;
  color: var(--jt-text-primary);
}

.note-text {
  margin: 0;
  color: var(--jt-text-secondary);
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
  color: var(--jt-text-secondary);
}

.field input,
.field select {
  background: var(--jt-surface-elevated);
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  color: var(--jt-text-primary);
  padding: 9px 10px;
}

.state-box {
  text-align: center;
  padding: 24px;
  color: var(--jt-text-secondary);
}

.error-box,
.error-text {
  color: var(--ion-color-danger);
}
</style>
