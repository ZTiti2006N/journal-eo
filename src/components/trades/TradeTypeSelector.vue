<template>
  <div class="type-selector" role="group" aria-label="Direction du trade">
    <button
      type="button"
      class="type-btn buy"
      :class="{ active: modelValue === 'BUY' }"
      @click="emit('update:modelValue', 'BUY')"
    >
      BUY (Long)
    </button>
    <button
      type="button"
      class="type-btn sell"
      :class="{ active: modelValue === 'SELL' }"
      @click="emit('update:modelValue', 'SELL')"
    >
      SELL (Short)
    </button>
  </div>
</template>

<script setup lang="ts">
import type { TradeDirection } from '@/types/trades/trade.types';

defineProps<{
  modelValue: TradeDirection;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: TradeDirection];
}>();
</script>

<style scoped>
.type-selector {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.type-btn {
  background: var(--jt-surface-elevated);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--jt-text-secondary);
  border-radius: 12px;
  padding: 12px;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
}

.type-btn.buy.active {
  background: rgba(34, 197, 94, 0.2);
  border-color: #22c55e;
  color: #22c55e;
}

.type-btn.sell.active {
  background: rgba(239, 68, 68, 0.2);
  border-color: #ef4444;
  color: #ef4444;
}
</style>
