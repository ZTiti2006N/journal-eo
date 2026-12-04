<template>
  <button type="button" class="trade-card" @click="emit('select', trade.id)">
    <div class="card-left">
      <div class="card-top">
        <span class="symbol">{{ trade.symbol }}</span>
        <span class="direction-badge" :class="trade.type.toLowerCase()">{{ trade.type }}</span>
        <TradeResultBadge :result="trade.result" />
      </div>
      <p class="card-meta">
        {{ formatDate(trade.openedAt) }} · {{ trade.lotSize }} lot(s)
        <span v-if="trade.strategy"> · {{ trade.strategy }}</span>
      </p>
    </div>

    <div class="card-right">
      <span class="profit" :class="profitClass">
        {{ trade.result === 'OPEN' ? 'En cours' : formatSignedMoney(trade.profit) }}
      </span>
      <span class="entry">Entrée : {{ trade.entryPrice }}</span>
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import TradeResultBadge from '@/components/trades/TradeResultBadge.vue';
import type { TradeRecord } from '@/types/trades/trade.types';

const props = withDefaults(
  defineProps<{
    trade: TradeRecord;
    currency?: string;
  }>(),
  {
    currency: 'USD',
  },
);

const emit = defineEmits<{
  select: [id: string];
}>();

const profitClass = computed(() => {
  if (props.trade.result === 'OPEN') {
    return 'neutral';
  }
  if (props.trade.profit > 0) {
    return 'positive';
  }
  if (props.trade.profit < 0) {
    return 'negative';
  }
  return 'neutral';
});

function formatDate(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Date inconnue';
}

function formatSignedMoney(amount: number): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: props.currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  if (amount > 0) {
    return `+${formatted}`;
  }
  if (amount < 0) {
    return `-${formatted}`;
  }
  return formatted;
}
</script>

<style scoped>
.trade-card {
  width: 100%;
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  text-align: left;
  cursor: pointer;
}

.card-top {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.symbol {
  font-size: 1rem;
  font-weight: 700;
  color: var(--jt-text-primary);
}

.direction-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 7px;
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

.card-meta {
  margin: 6px 0 0;
  font-size: 0.8rem;
  color: var(--jt-text-secondary);
}

.card-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  flex-shrink: 0;
}

.profit {
  font-size: 0.98rem;
  font-weight: 700;
}

.profit.positive {
  color: #22c55e;
}

.profit.negative {
  color: #ef4444;
}

.profit.neutral {
  color: #38bdf8;
}

.entry {
  font-size: 0.76rem;
  color: var(--jt-text-secondary);
}
</style>
