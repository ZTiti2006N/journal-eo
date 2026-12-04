<template>
  <button
    type="button"
    class="calendar-day"
    :class="dayClasses"
    :disabled="!cell.dateKey"
    :aria-hidden="cell.dateKey ? undefined : 'true'"
    :aria-pressed="cell.dateKey ? selected : undefined"
    :aria-label="cell.dateKey ? accessibleLabel : undefined"
    :title="cell.dateKey ? accessibleLabel : undefined"
    role="gridcell"
    @click="cell.dateKey && emit('select', cell.dateKey)"
  >
    <span v-if="cell.dayNumber !== null" class="day-number">{{ cell.dayNumber }}</span>
    <span v-if="cell.summary" class="day-profit">{{ compactProfit(cell.summary.netProfit) }}</span>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { CalendarDayCell as CalendarDayCellData } from '@/types/calendar/calendar.types';

const props = defineProps<{
  cell: CalendarDayCellData;
  currency: string;
  selectedDateKey: string;
  todayDateKey: string;
}>();

const emit = defineEmits<{
  select: [dateKey: string];
}>();

const selected = computed(() => props.cell.dateKey === props.selectedDateKey);
const dayClasses = computed(() => {
  const classes: string[] = [];
  if (selected.value) {
    classes.push('is-selected');
  }
  if (props.cell.dateKey === props.todayDateKey) {
    classes.push('is-today');
  }
  if (!props.cell.dateKey || !props.cell.summary) {
    classes.push('no-trade');
  } else if (props.cell.summary.netProfit > 0) {
    classes.push('is-positive');
  } else if (props.cell.summary.netProfit < 0) {
    classes.push('is-negative');
  } else {
    classes.push('is-neutral-result');
  }
  return classes;
});

const accessibleLabel = computed(() => {
  if (!props.cell.dateKey || !props.cell.summary) {
    return props.cell.dateKey ? `${formatDate(props.cell.dateKey)}, aucun trade clôturé` : undefined;
  }
  return `${formatDate(props.cell.dateKey)}, ${props.cell.summary.tradeCount} trade(s), ${formatMoney(props.cell.summary.netProfit)}`;
});

function formatDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: props.currency }).format(value);
}

function compactProfit(value: number): string {
  if (value === 0) {
    return '0';
  }
  const formatted = new Intl.NumberFormat('fr-FR', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Math.abs(value));
  return `${value > 0 ? '+' : '−'}${formatted}`;
}
</script>

<style scoped>
.calendar-day {
  display: flex;
  min-width: 0;
  min-height: 70px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  padding: 8px;
  border: 1px solid transparent;
  border-radius: 12px;
  background: rgba(148, 163, 184, 0.06);
  color: #dbe4ef;
  text-align: left;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    transform 140ms ease;
}

.calendar-day:not(:disabled) {
  cursor: pointer;
}

.calendar-day:not(:disabled):hover {
  background-color: rgba(148, 163, 184, 0.13);
}

.calendar-day:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}

.calendar-day:disabled {
  visibility: hidden;
}

.day-number {
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1;
}

.day-profit {
  max-width: 100%;
  overflow: hidden;
  font-size: 0.76rem;
  font-weight: 700;
  line-height: 1.15;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.is-positive {
  background: rgba(34, 197, 94, 0.11);
  color: #86efac;
}

.is-negative {
  background: rgba(248, 113, 113, 0.11);
  color: #fca5a5;
}

.is-neutral-result {
  background: rgba(148, 163, 184, 0.1);
  color: var(--jt-text-secondary);
}

.no-trade {
  color: var(--jt-text-secondary);
}

.is-today {
  border-color: rgba(96, 165, 250, 0.65);
}

.is-selected {
  border-color: #60a5fa;
  box-shadow: 0 0 0 1px rgba(96, 165, 250, 0.22);
}

@media (max-width: 420px) {
  .calendar-day {
    min-height: 58px;
    padding: 6px 4px;
    border-radius: 9px;
  }

  .day-number {
    font-size: 0.75rem;
  }

  .day-profit {
    font-size: 0.66rem;
  }
}
</style>
