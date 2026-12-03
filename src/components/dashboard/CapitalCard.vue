<template>
  <article class="capital-card">
    <div class="capital-main">
      <div>
        <p class="capital-label">Capital actuel</p>
        <p class="capital-value">{{ formatMoney(currentCapital) }}</p>
      </div>
      <span class="capital-icon" aria-hidden="true">
        <ion-icon :icon="walletOutline" />
      </span>
    </div>

    <div class="capital-footer">
      <div class="period-result">
        <span class="result-label">P&amp;L net · {{ periodLabel }}</span>
        <strong class="result-value" :class="profitTone">{{ formatSignedMoney(netProfit) }}</strong>
        <span class="result-percent" :class="profitTone"> {{ formatReturnPercent }} du capital initial </span>
      </div>
      <svg
        v-if="sparklinePoints"
        class="sparkline"
        :class="profitTone"
        viewBox="0 0 100 48"
        preserveAspectRatio="none"
        role="img"
        :aria-label="`Évolution du capital pour ${periodLabel}`"
      >
        <polyline :points="sparklinePoints" />
      </svg>
    </div>

    <p class="initial-capital">Capital initial : {{ formatMoney(initialCapital) }}</p>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { walletOutline } from 'ionicons/icons';
import { computed } from 'vue';

import type { EquityPoint } from '@/types/dashboard/dashboard.types';

const props = defineProps<{
  initialCapital: number;
  currentCapital: number;
  netProfit: number;
  equityCurve: EquityPoint[];
  currency: string;
  periodLabel: string;
}>();

const profitTone = computed(() => {
  if (props.netProfit > 0) return 'positive';
  if (props.netProfit < 0) return 'negative';
  return 'neutral';
});

const formatReturnPercent = computed(() => {
  if (props.initialCapital <= 0) return '—';
  const percentage = (props.netProfit / props.initialCapital) * 100;
  const sign = percentage > 0 ? '+' : '';
  return `${sign}${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(percentage)}%`;
});

const sparklinePoints = computed(() => {
  const values = props.equityCurve.map((point) => point.equity);
  if (values.length < 2) return '';

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 42 - ((value - min) / range) * 36;
      return `${x},${y}`;
    })
    .join(' ');
});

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
  if (amount > 0) return `+${formatted}`;
  if (amount < 0) return `-${formatted}`;
  return formatted;
}
</script>

<style scoped>
.capital-card {
  position: relative;
  overflow: hidden;
  padding: 20px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-xl);
  background: radial-gradient(ellipse at 100% 0, var(--jt-accent-soft), transparent 48%), var(--jt-surface);
}

.capital-main,
.capital-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.capital-label,
.result-label,
.initial-capital {
  margin: 0;
  color: var(--jt-text-secondary);
}

.capital-label {
  font-size: 0.88rem;
  font-weight: 600;
}

.capital-value {
  margin: 8px 0 0;
  color: var(--jt-text-primary);
  font-size: clamp(1.8rem, 8vw, 2.45rem);
  font-weight: 750;
  letter-spacing: -0.045em;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.capital-icon {
  display: grid;
  flex: 0 0 42px;
  width: 42px;
  height: 42px;
  place-items: center;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-md);
  background: var(--jt-surface-elevated);
  color: var(--jt-accent);
  font-size: 1.2rem;
}

.capital-footer {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--jt-border);
}

.period-result {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.result-label {
  font-size: 0.76rem;
}

.result-value {
  font-size: 1.05rem;
  font-weight: 700;
  overflow-wrap: anywhere;
}

.result-percent {
  font-size: 0.76rem;
  font-weight: 600;
}

.positive {
  color: var(--jt-profit);
}

.negative {
  color: var(--jt-loss);
}

.neutral {
  color: var(--jt-text-secondary);
}

.sparkline {
  flex: 0 0 34%;
  width: 34%;
  height: 48px;
}

.sparkline polyline {
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.initial-capital {
  margin-top: 14px;
  font-size: 0.74rem;
}

@media (min-width: 700px) {
  .capital-card {
    padding: 24px;
  }
}
</style>
