<template>
  <DashboardMetricCard label="Win rate" :value="formattedWinRate" :icon="trophyOutline">
    <template #detail> {{ winningTradesCount }} gagnant(s) / {{ decisiveTradesCount }} trade(s) décisif(s) </template>
  </DashboardMetricCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { trophyOutline } from 'ionicons/icons';

import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard.vue';

const props = defineProps<{
  winRate: number;
  winningTradesCount: number;
  decisiveTradesCount: number;
}>();

const formattedWinRate = computed(
  () =>
    `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(props.winRate)}%`,
);
</script>
