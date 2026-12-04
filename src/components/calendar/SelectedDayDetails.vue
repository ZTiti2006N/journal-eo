<template>
  <section class="day-details" aria-live="polite">
    <header class="details-heading">
      <div>
        <p class="eyebrow">JOURNÉE SÉLECTIONNÉE</p>
        <h2>{{ formattedDate }}</h2>
      </div>
      <strong class="daily-profit" :class="profitClass(netProfit)">{{ formatMoney(netProfit) }}</strong>
    </header>

    <div class="daily-breakdown" aria-label="Résultats de la journée">
      <div>
        <span>Trades</span><strong>{{ summary?.tradeCount ?? 0 }}</strong>
      </div>
      <div>
        <span>Gains</span><strong class="positive">{{ summary?.wins ?? 0 }}</strong>
      </div>
      <div>
        <span>Pertes</span><strong class="negative">{{ summary?.losses ?? 0 }}</strong>
      </div>
      <div>
        <span>Break-even</span><strong>{{ summary?.breakEvens ?? 0 }}</strong>
      </div>
    </div>

    <p v-if="!summary" class="empty-day">
      <span>Aucun trade clôturé à cette date.</span>
      <span>Les trades ouverts ne sont pas inclus dans le calendrier.</span>
    </p>

    <div v-else class="trade-list" aria-label="Trades clôturés ce jour">
      <button
        v-for="trade in summary.trades"
        :key="trade.id"
        type="button"
        class="trade-row"
        :aria-label="`Ouvrir ${trade.symbol} ${trade.type}, ${formatMoney(trade.profit)}`"
        @click="emit('openTrade', trade.id)"
      >
        <span class="trade-main">
          <strong>{{ trade.symbol }}</strong>
          <span>{{ trade.type === 'BUY' ? 'Achat' : 'Vente' }} · {{ formatClosedTime(trade) }}</span>
        </span>
        <span class="trade-outcome" :class="resultClass(trade.profit)">
          <span>{{ resultLabel(trade.profit) }}</span>
          <strong>{{ formatMoney(trade.profit) }}</strong>
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { TradingDaySummary } from '@/types/calendar/calendar.types';
import type { TradeRecord } from '@/types/trades/trade.types';

const props = defineProps<{
  selectedDate: Date;
  summary: TradingDaySummary | null;
  currency: string;
}>();

const emit = defineEmits<{
  openTrade: [tradeId: string];
}>();

const formattedDate = computed(() =>
  props.selectedDate.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }),
);
const netProfit = computed(() => props.summary?.netProfit ?? 0);

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: props.currency }).format(value);
}

function profitClass(value: number): string {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
}

function resultClass(value: number): string {
  return profitClass(value);
}

function resultLabel(value: number): string {
  return value > 0 ? 'Gain' : value < 0 ? 'Perte' : 'Break-even';
}

function formatClosedTime(trade: TradeRecord): string {
  const closedAt = trade.closedAt;
  const date = closedAt && typeof closedAt.toDate === 'function' ? closedAt.toDate() : null;
  return date ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : 'Heure inconnue';
}
</script>

<style scoped>
.day-details {
  min-width: 0;
  padding: 20px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  border-radius: 18px;
  background: var(--jt-surface);
}

.details-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.eyebrow {
  margin: 0 0 5px;
  color: var(--jt-text-muted);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
}

h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 1.1rem;
  text-transform: capitalize;
}

.daily-profit {
  font-size: 1.15rem;
  text-align: right;
  white-space: nowrap;
}

.positive {
  color: #86efac;
}

.negative {
  color: #fca5a5;
}

.neutral {
  color: var(--jt-text-secondary);
}

.daily-breakdown {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 18px 0;
  padding: 14px 0;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
}

.daily-breakdown div {
  display: grid;
  gap: 5px;
}

.daily-breakdown span {
  color: var(--jt-text-secondary);
  font-size: 0.72rem;
}

.daily-breakdown strong {
  color: var(--jt-text-primary);
  font-size: 0.95rem;
}

.daily-breakdown strong.positive {
  color: #86efac;
}

.daily-breakdown strong.negative {
  color: #fca5a5;
}

.empty-day {
  display: grid;
  gap: 5px;
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.9rem;
}

.empty-day span + span {
  color: var(--jt-text-muted);
  font-size: 0.78rem;
}

.trade-list {
  display: grid;
}

.trade-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-width: 0;
  padding: 12px 0;
  border: 0;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08);
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.trade-row:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.trade-row:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 3px;
}

.trade-main,
.trade-outcome {
  display: grid;
  gap: 4px;
}

.trade-main strong {
  color: var(--jt-text-primary);
  font-size: 0.9rem;
}

.trade-main span,
.trade-outcome span {
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
}

.trade-outcome {
  text-align: right;
}

.trade-outcome strong {
  font-size: 0.87rem;
  white-space: nowrap;
}

.trade-outcome.positive strong {
  color: #86efac;
}

.trade-outcome.negative strong {
  color: #fca5a5;
}

.trade-outcome.neutral strong {
  color: var(--jt-text-secondary);
}

@media (max-width: 420px) {
  .day-details {
    padding: 16px;
  }

  .daily-breakdown {
    gap: 6px;
  }

  .daily-breakdown span {
    font-size: 0.67rem;
  }

  .daily-profit {
    font-size: 1rem;
  }
}
</style>
