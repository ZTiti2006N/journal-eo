<template>
  <DashboardMetricCard label="Trades clôturés" :value="String(closedTradesCount)" :icon="pulseOutline">
    <template #detail>
      <span class="win">{{ winningTradesCount }} gagnant(s)</span>
      <span class="loss">{{ losingTradesCount }} perdant(s)</span>
      <span>{{ breakEvenTradesCount }} BE</span>
    </template>
  </DashboardMetricCard>
</template>

<script setup lang="ts">
import { pulseOutline } from 'ionicons/icons';

import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard.vue';

defineProps<{
  closedTradesCount: number;
  winningTradesCount: number;
  losingTradesCount: number;
  breakEvenTradesCount: number;
}>();
</script>

<style scoped>
.win {
  color: var(--jt-profit);
}

.loss {
  color: var(--jt-loss);
}
</style>
