<template>
  <span class="result-badge" :class="result.toLowerCase()">
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { TradeResult } from '@/types/trades/trade.types';

const props = defineProps<{
  result: TradeResult;
}>();

const label = computed(() => {
  switch (props.result) {
    case 'WIN':
      return 'Gagnant';
    case 'LOSS':
      return 'Perdant';
    case 'BREAK_EVEN':
      return 'Break-even';
    case 'OPEN':
    default:
      return 'Ouvert';
  }
});
</script>

<style scoped>
.result-badge {
  display: inline-flex;
  align-items: center;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}

.result-badge.win {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.result-badge.loss {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.result-badge.break_even {
  background: rgba(148, 163, 184, 0.16);
  color: var(--jt-text-secondary);
}

.result-badge.open {
  background: rgba(56, 189, 248, 0.16);
  color: #38bdf8;
}
</style>
