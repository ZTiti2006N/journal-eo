<template>
  <article class="metric-card">
    <div class="card-top">
      <span class="icon-badge" :class="netProfit >= 0 ? 'positive' : 'negative'">
        <ion-icon :icon="trendingUpOutline" />
      </span>
      <span class="card-label">Profit net</span>
    </div>
    <p class="card-value" :class="netProfit >= 0 ? 'positive-text' : 'negative-text'">
      {{ formatSignedMoney(netProfit) }}
    </p>
    <div class="card-breakdown">
      <span class="positive-text">+{{ formatMoney(totalProfit) }}</span>
      <span class="negative-text">-{{ formatMoney(totalLoss) }}</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { trendingUpOutline } from 'ionicons/icons';

const props = defineProps<{
  netProfit: number;
  totalProfit: number;
  totalLoss: number;
  currency: string;
}>();

function formatMoney(amount: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: props.currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatSignedMoney(amount: number): string {
  const formatted = formatMoney(Math.abs(amount));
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
.metric-card {
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.card-top {
  display: flex;
  align-items: center;
  gap: 10px;
}

.icon-badge {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
}

.icon-badge.positive {
  background: rgba(34, 197, 94, 0.14);
  color: #22c55e;
}

.icon-badge.negative {
  background: rgba(239, 68, 68, 0.14);
  color: #ef4444;
}

.card-label {
  color: var(--jt-text-secondary);
  font-size: 0.85rem;
  font-weight: 500;
}

.card-value {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 700;
}

.card-breakdown {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 600;
}

.positive-text {
  color: #22c55e;
}

.negative-text {
  color: #ef4444;
}
</style>
