<template>
  <article class="metric-card">
    <div class="card-top">
      <span class="icon-badge">
        <ion-icon :icon="walletOutline" />
      </span>
      <span class="card-label">Capital actuel</span>
    </div>
    <p class="card-value">{{ formatMoney(currentCapital) }}</p>
    <p class="card-sub">Initial : {{ formatMoney(initialCapital) }}</p>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { walletOutline } from 'ionicons/icons';

const props = defineProps<{
  initialCapital: number;
  currentCapital: number;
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
</script>

<style scoped>
.metric-card {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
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
  background: rgba(212, 255, 90, 0.14);
  color: #d4ff5a;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
}

.card-label {
  color: #94a3b8;
  font-size: 0.85rem;
  font-weight: 500;
}

.card-value {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 700;
  color: #f8fafc;
}

.card-sub {
  margin: 0;
  font-size: 0.8rem;
  color: #94a3b8;
}
</style>
