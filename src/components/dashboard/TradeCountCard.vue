<template>
  <article class="metric-card">
    <div class="card-top">
      <span class="icon-badge">
        <ion-icon :icon="pulseOutline" />
      </span>
      <span class="card-label">Trades clôturés</span>
    </div>
    <p class="card-value">{{ closedTradesCount }}</p>
    <div class="card-breakdown">
      <span class="win">{{ winningTradesCount }} G</span>
      <span class="loss">{{ losingTradesCount }} P</span>
      <span class="be">{{ breakEvenTradesCount }} BE</span>
    </div>
  </article>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { pulseOutline } from 'ionicons/icons';

defineProps<{
  closedTradesCount: number;
  winningTradesCount: number;
  losingTradesCount: number;
  breakEvenTradesCount: number;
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
  background: rgba(168, 85, 247, 0.14);
  color: #c084fc;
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

.card-breakdown {
  display: flex;
  gap: 10px;
  font-size: 0.8rem;
  font-weight: 600;
}

.win {
  color: #22c55e;
}

.loss {
  color: #ef4444;
}

.be {
  color: #94a3b8;
}
</style>
