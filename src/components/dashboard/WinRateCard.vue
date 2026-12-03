<template>
  <article class="metric-card">
    <div class="card-top">
      <span class="icon-badge">
        <ion-icon :icon="trophyOutline" />
      </span>
      <span class="card-label">Win Rate</span>
    </div>
    <p class="card-value">{{ winRate.toFixed(1) }}%</p>
    <p class="card-sub">{{ winningTradesCount }} gagnant(s) / {{ closedTradesCount }} clôturé(s)</p>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { trophyOutline } from 'ionicons/icons';

defineProps<{
  winRate: number;
  winningTradesCount: number;
  closedTradesCount: number;
}>();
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
  background: rgba(56, 189, 248, 0.14);
  color: #38bdf8;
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
