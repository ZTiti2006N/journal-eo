<template>
  <form class="trade-form" novalidate @submit.prevent="handleSubmit">
    <div class="form-section">
      <div class="field">
        <span>Symbole *</span>
        <SymbolSelector v-model="symbol" :disabled="props.loading" />
      </div>

      <div class="field">
        <span>Direction *</span>
        <TradeTypeSelector v-model="type" />
      </div>

      <div class="price-grid-2x2">
        <label class="field price-card">
          <span>Entry *</span>
          <input
            v-model="entryPrice"
            class="jt-numeric price-input"
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
            required
          />
        </label>
        <label class="field price-card">
          <span>Stop Loss</span>
          <input
            v-model="stopLoss"
            class="jt-numeric price-input"
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
          />
        </label>
        <label class="field price-card">
          <span>Take Profit</span>
          <input
            v-model="takeProfit"
            class="jt-numeric price-input"
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
          />
        </label>
        <label class="field price-card">
          <span>Exit</span>
          <input
            v-model="exitPrice"
            class="jt-numeric price-input"
            type="number"
            step="any"
            min="0"
            placeholder="0.00"
          />
        </label>
      </div>

      <div class="grid-2">
        <label class="field">
          <span>Taille (lots) *</span>
          <input v-model="lotSize" class="jt-numeric" type="number" step="any" min="0" placeholder="0.10" required />
        </label>
        <label class="field">
          <span>Statut / Résultat *</span>
          <select v-model="result">
            <option value="OPEN">Ouvert</option>
            <option value="WIN">Gagnant (WIN)</option>
            <option value="LOSS">Perdant (LOSS)</option>
            <option value="BREAK_EVEN">Break-even</option>
          </select>
        </label>
      </div>
    </div>

    <div class="form-section">
      <div v-if="result !== 'OPEN'" class="field">
        <div class="label-row">
          <span>Profit / Perte ({{ currency }}) *</span>
          <button v-if="canEstimate" type="button" class="estimate-btn" @click="applyEstimate">Estimer</button>
        </div>
        <input v-model="profit" type="number" step="any" placeholder="Ex : 125.50 ou -45.00" required />
      </div>

      <div class="grid-2">
        <label class="field">
          <span>Date d'ouverture *</span>
          <input v-model="openedAt" type="datetime-local" required />
        </label>
        <label v-if="result !== 'OPEN'" class="field">
          <span>Date de fermeture</span>
          <input v-model="closedAt" type="datetime-local" />
        </label>
      </div>
    </div>

    <div class="form-section">
      <label class="field">
        <span>Stratégie</span>
        <input v-model="strategy" type="text" placeholder="Ex : Breakout, Pullback, ICT..." />
      </label>

      <label class="field">
        <span>Notes</span>
        <textarea v-model="note" rows="3" placeholder="Contexte, émotions, respect du plan..."></textarea>
      </label>

      <TradeImageUploader
        :images="tradeImages"
        :reserved-count="externalImageUrls.length"
        :disabled="props.loading"
        @uploaded="addUploadedImage"
        @remove="removeImage"
        @upload-state="setUploadState"
      />

      <label class="field">
        <span>Ajouter des URL d'images externes (une par ligne)</span>
        <textarea v-model="imageUrlsText" rows="2" placeholder="https://..."></textarea>
      </label>
    </div>

    <p v-if="formError" class="error-text" role="alert">{{ formError }}</p>

    <ion-button expand="block" type="submit" class="submit-btn" :disabled="props.loading || uploadingImages">
      <ion-spinner v-if="props.loading" name="crescent" />
      <ion-spinner v-else-if="uploadingImages" name="crescent" />
      <span v-else>{{ submitLabel }}</span>
    </ion-button>
  </form>
</template>

<script setup lang="ts">
import { IonButton, IonSpinner } from '@ionic/vue';
import { Timestamp } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';

import TradeImageUploader from '@/components/trades/TradeImageUploader.vue';
import SymbolSelector from '@/components/trades/SymbolSelector.vue';
import TradeTypeSelector from '@/components/trades/TradeTypeSelector.vue';
import { estimateTradeProfit, getSymbolContractSpec, getTradeImages } from '@/services/trades/tradeService';
import { isValidTradeOutcomeProfit } from '@/services/trades/tradeValidation';
import type { TradeDirection, TradeImage, TradeInput, TradeRecord, TradeResult } from '@/types/trades/trade.types';
import { normalizeTradeSymbol } from '@/utils/tradeSymbol';

const props = withDefaults(
  defineProps<{
    initialTrade?: TradeRecord | null;
    loading?: boolean;
    submitLabel?: string;
    currency?: string;
  }>(),
  {
    initialTrade: null,
    loading: false,
    submitLabel: 'Enregistrer la transaction',
    currency: 'USD',
  },
);

const emit = defineEmits<{
  submit: [payload: TradeInput];
}>();

function toLocalDateTimeInput(value: unknown): string {
  const date =
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
      ? (value as { toDate: () => Date }).toDate()
      : new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const symbol = ref('');
const type = ref<TradeDirection>('BUY');
const entryPrice = ref('');
const exitPrice = ref('');
const stopLoss = ref('');
const takeProfit = ref('');
const lotSize = ref('');
const profit = ref('0');
const result = ref<TradeResult>('OPEN');
const strategy = ref('');
const note = ref('');
const imageUrlsText = ref('');
const openedAt = ref(toLocalDateTimeInput(null));
const closedAt = ref(toLocalDateTimeInput(null));
const formError = ref('');
const MAX_TRADE_IMAGES = 10;
const tradeImages = ref<TradeImage[]>([]);
const imageUploadState = ref({ uploading: false, failed: 0 });
const uploadingImages = computed(() => imageUploadState.value.uploading);
const externalImageUrls = computed(() =>
  imageUrlsText.value
    .split(/\r?\n/)
    .map((url) => url.trim())
    .filter(Boolean),
);

watch(
  () => props.initialTrade,
  (trade) => {
    imageUrlsText.value = '';
    if (!trade) {
      tradeImages.value = [];
      return;
    }
    symbol.value = trade.symbol;
    type.value = trade.type;
    entryPrice.value = String(trade.entryPrice);
    exitPrice.value = trade.exitPrice !== null ? String(trade.exitPrice) : '';
    stopLoss.value = trade.stopLoss !== null ? String(trade.stopLoss) : '';
    takeProfit.value = trade.takeProfit !== null ? String(trade.takeProfit) : '';
    lotSize.value = String(trade.lotSize);
    profit.value = String(trade.profit);
    result.value = trade.result;
    strategy.value = trade.strategy;
    note.value = trade.note;
    tradeImages.value = getTradeImages(trade);
    openedAt.value = toLocalDateTimeInput(trade.openedAt);
    closedAt.value = trade.closedAt ? toLocalDateTimeInput(trade.closedAt) : toLocalDateTimeInput(null);
  },
  { immediate: true },
);

function addUploadedImage(image: TradeImage): void {
  tradeImages.value.push(image);
}

function removeImage(image: TradeImage): void {
  const index = tradeImages.value.findIndex((entry) => entry.secureUrl === image.secureUrl);
  if (index >= 0) {
    tradeImages.value.splice(index, 1);
  }
}

function setUploadState(state: { uploading: boolean; failed: number }): void {
  imageUploadState.value = state;
}

const canEstimate = computed(() => {
  const parsedEntry = Number(entryPrice.value);
  const parsedExit = Number(exitPrice.value);
  const parsedLot = Number(lotSize.value);
  return (
    Boolean(getSymbolContractSpec(symbol.value)) &&
    Number.isFinite(parsedEntry) &&
    parsedEntry > 0 &&
    Number.isFinite(parsedExit) &&
    parsedExit > 0 &&
    Number.isFinite(parsedLot) &&
    parsedLot > 0
  );
});

function applyEstimate() {
  const estimated = estimateTradeProfit({
    symbol: symbol.value,
    type: type.value,
    entryPrice: Number(entryPrice.value),
    exitPrice: Number(exitPrice.value),
    lotSize: Number(lotSize.value),
  });
  if (estimated !== null) {
    profit.value = String(estimated);
  }
}

function parseOptionalPositive(value: string, label: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${label} doit être un nombre positif.`);
  }
  return parsed;
}

function handleSubmit() {
  formError.value = '';

  if (uploadingImages.value) {
    formError.value = 'Attendez la fin des téléversements avant d’enregistrer le trade.';
    return;
  }
  if (imageUploadState.value.failed > 0) {
    formError.value = 'Une ou plusieurs images ne sont pas téléversées. Réessayez ou retirez-les avant de continuer.';
    return;
  }

  const cleanSymbol = normalizeTradeSymbol(symbol.value);
  if (!cleanSymbol) {
    formError.value = 'Veuillez saisir un symbole (ex : XAUUSD).';
    return;
  }

  const parsedEntry = Number(entryPrice.value);
  if (!Number.isFinite(parsedEntry) || parsedEntry <= 0) {
    formError.value = "Le prix d'entrée doit être supérieur à 0.";
    return;
  }

  const parsedLot = Number(lotSize.value);
  if (!Number.isFinite(parsedLot) || parsedLot <= 0) {
    formError.value = 'La taille de position (lots) doit être supérieure à 0.';
    return;
  }

  let parsedExit: number | null;
  let parsedSl: number | null;
  let parsedTp: number | null;
  try {
    parsedExit = parseOptionalPositive(exitPrice.value, 'Le prix de sortie');
    parsedSl = parseOptionalPositive(stopLoss.value, 'Le Stop Loss');
    parsedTp = parseOptionalPositive(takeProfit.value, 'Le Take Profit');
  } catch (error) {
    formError.value = error instanceof Error ? error.message : 'Valeur numérique invalide.';
    return;
  }

  let parsedProfit = 0;
  if (result.value !== 'OPEN') {
    parsedProfit = Number(profit.value);
    if (!isValidTradeOutcomeProfit(result.value, parsedProfit)) {
      formError.value = 'Le profit doit être positif pour un gain, négatif pour une perte et nul pour un break-even.';
      return;
    }
  }

  const openedDate = new Date(openedAt.value);
  if (Number.isNaN(openedDate.getTime())) {
    formError.value = "La date d'ouverture est invalide.";
    return;
  }

  let closedTimestamp: Timestamp | null = null;
  if (result.value !== 'OPEN') {
    const closedDate = closedAt.value ? new Date(closedAt.value) : new Date();
    if (Number.isNaN(closedDate.getTime())) {
      formError.value = 'La date de fermeture est invalide.';
      return;
    }
    closedTimestamp = Timestamp.fromDate(closedDate);
  }

  if (tradeImages.value.length + externalImageUrls.value.length > MAX_TRADE_IMAGES) {
    formError.value = `Un trade ne peut pas contenir plus de ${MAX_TRADE_IMAGES} images.`;
    return;
  }
  if (
    externalImageUrls.value.some((url) => {
      try {
        return !['http:', 'https:'].includes(new URL(url).protocol);
      } catch {
        return true;
      }
    })
  ) {
    formError.value = 'Chaque URL d’image doit être une adresse HTTP ou HTTPS valide.';
    return;
  }

  const images: TradeImage[] = [
    ...tradeImages.value,
    ...externalImageUrls.value.map((secureUrl) => ({
      secureUrl,
      publicId: null,
    })),
  ];
  const imageUrls = images.map((image) => image.secureUrl);
  const imagePublicIds = images.map((image) => image.publicId);

  emit('submit', {
    symbol: cleanSymbol,
    type: type.value,
    entryPrice: parsedEntry,
    exitPrice: parsedExit,
    stopLoss: parsedSl,
    takeProfit: parsedTp,
    lotSize: parsedLot,
    profit: parsedProfit,
    result: result.value,
    strategy: strategy.value.trim(),
    note: note.value.trim(),
    imageUrls,
    imagePublicIds,
    openedAt: Timestamp.fromDate(openedDate),
    closedAt: closedTimestamp,
  });
}
</script>

<style scoped>
.trade-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-section {
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 480px) {
  .grid-2 {
    grid-template-columns: 1fr;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.82rem;
  color: var(--jt-text-secondary);
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.estimate-btn {
  background: var(--jt-accent-soft);
  color: var(--jt-accent);
  border: 1px solid var(--jt-accent);
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.field input,
.field select,
.field textarea {
  background: var(--jt-surface-elevated);
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  color: var(--jt-text-primary);
  padding: 10px 12px;
  font-size: 0.92rem;
  font-family: inherit;
}

.field input[type='file'] {
  padding: 9px;
}

.field small {
  color: var(--jt-text-muted);
  font-size: 0.72rem;
  line-height: 1.4;
}

.error-text {
  margin: 0;
  color: var(--jt-loss);
  font-size: 0.88rem;
}

.price-grid-2x2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.price-card {
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  padding: 12px 14px;
}

.price-input {
  font-size: 1.25rem !important;
  font-weight: 700 !important;
  background: transparent !important;
  border: none !important;
  padding: 4px 0 0 !important;
  min-height: 36px !important;
}

.submit-btn {
  --background: var(--jt-accent);
  --color: var(--ion-color-primary-contrast);
  --border-radius: 16px;
  font-weight: 700;
  height: 50px;
}
</style>
