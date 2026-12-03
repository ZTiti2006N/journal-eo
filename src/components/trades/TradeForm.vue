<template>
  <form class="trade-form" novalidate @submit.prevent="handleSubmit">
    <div class="form-section">
      <label class="field">
        <span>Symbole *</span>
        <input v-model="symbol" type="text" placeholder="Ex : XAUUSD, EURUSD, BTCUSD" required />
      </label>

      <div class="field">
        <span>Direction *</span>
        <TradeTypeSelector v-model="type" />
      </div>

      <div class="grid-2">
        <label class="field">
          <span>Prix d'entrée *</span>
          <input v-model="entryPrice" type="number" step="any" min="0" placeholder="0.00" required />
        </label>
        <label class="field">
          <span>Taille (lots) *</span>
          <input v-model="lotSize" type="number" step="any" min="0" placeholder="0.10" required />
        </label>
      </div>

      <div class="grid-2">
        <label class="field">
          <span>Stop Loss</span>
          <input v-model="stopLoss" type="number" step="any" min="0" placeholder="Facultatif" />
        </label>
        <label class="field">
          <span>Take Profit</span>
          <input v-model="takeProfit" type="number" step="any" min="0" placeholder="Facultatif" />
        </label>
      </div>
    </div>

    <div class="form-section">
      <div class="grid-2">
        <label class="field">
          <span>Statut / Résultat *</span>
          <select v-model="result">
            <option value="OPEN">Ouvert</option>
            <option value="WIN">Gagnant (WIN)</option>
            <option value="LOSS">Perdant (LOSS)</option>
            <option value="BREAK_EVEN">Break-even</option>
          </select>
        </label>

        <label class="field">
          <span>Prix de sortie</span>
          <input v-model="exitPrice" type="number" step="any" min="0" placeholder="Facultatif" />
        </label>
      </div>

      <div v-if="result !== 'OPEN'" class="field">
        <div class="label-row">
          <span>Profit / Perte ({{ currency }}) *</span>
          <button v-if="canEstimate" type="button" class="estimate-btn" @click="applyEstimate">
            Estimer
          </button>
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

      <label class="field">
        <span>URLs d'images (une par ligne)</span>
        <textarea v-model="imageUrlsText" rows="2" placeholder="https://..."></textarea>
      </label>
    </div>

    <p v-if="formError" class="error-text" role="alert">{{ formError }}</p>

    <ion-button expand="block" type="submit" class="submit-btn" :disabled="loading">
      <ion-spinner v-if="loading" name="crescent" />
      <span v-else>{{ submitLabel }}</span>
    </ion-button>
  </form>
</template>

<script setup lang="ts">
import { IonButton, IonSpinner } from '@ionic/vue';
import { Timestamp } from 'firebase/firestore';
import { computed, ref, watch } from 'vue';

import TradeTypeSelector from '@/components/trades/TradeTypeSelector.vue';
import { estimateTradeProfit, getSymbolContractSpec } from '@/services/trades/tradeService';
import type { TradeDirection, TradeInput, TradeRecord, TradeResult } from '@/types/trades/trade.types';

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

watch(
  () => props.initialTrade,
  (trade) => {
    if (!trade) {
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
    imageUrlsText.value = trade.imageUrls.join('\n');
    openedAt.value = toLocalDateTimeInput(trade.openedAt);
    closedAt.value = trade.closedAt ? toLocalDateTimeInput(trade.closedAt) : toLocalDateTimeInput(null);
  },
  { immediate: true },
);

const canEstimate = computed(() => {
  return (
    Boolean(getSymbolContractSpec(symbol.value)) &&
    Number(entryPrice.value) > 0 &&
    Number(exitPrice.value) > 0 &&
    Number(lotSize.value) > 0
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
  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(`${label} doit être un nombre positif.`);
  }
  return parsed;
}

function handleSubmit() {
  formError.value = '';

  const cleanSymbol = symbol.value.trim().toUpperCase();
  if (!cleanSymbol) {
    formError.value = 'Veuillez saisir un symbole (ex : XAUUSD).';
    return;
  }

  const parsedEntry = Number(entryPrice.value);
  if (Number.isNaN(parsedEntry) || parsedEntry <= 0) {
    formError.value = "Le prix d'entrée doit être supérieur à 0.";
    return;
  }

  const parsedLot = Number(lotSize.value);
  if (Number.isNaN(parsedLot) || parsedLot <= 0) {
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
    if (Number.isNaN(parsedProfit)) {
      formError.value = 'Veuillez saisir un montant de profit ou perte valide.';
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

  const imageUrls = imageUrlsText.value
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, 10);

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
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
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
  color: #94a3b8;
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.estimate-btn {
  background: rgba(212, 255, 90, 0.16);
  color: #d4ff5a;
  border: 1px solid rgba(212, 255, 90, 0.4);
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
}

.field input,
.field select,
.field textarea {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  color: #f8fafc;
  padding: 10px 12px;
  font-size: 0.92rem;
  font-family: inherit;
}

.error-text {
  margin: 0;
  color: #ef4444;
  font-size: 0.88rem;
}

.submit-btn {
  --background: #d4ff5a;
  --color: #0b1120;
  --border-radius: 14px;
  font-weight: 700;
  height: 48px;
}
</style>
