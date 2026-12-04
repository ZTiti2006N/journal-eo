<template>
  <section class="calendar-card">
    <div class="section-heading">
      <div>
        <h2>Calendrier de trading</h2>
        <p>Profit / perte journalier des 90 derniers jours. Les jours sans clôture restent vides.</p>
      </div>
    </div>
    <div class="calendar-scroll">
      <div class="calendar-grid" role="grid" aria-label="Résultat quotidien des 90 derniers jours">
        <span v-for="label in weekdayLabels" :key="label" class="weekday">{{ label }}</span>
        <span
          v-for="cell in cells"
          :key="cell.key"
          class="day-cell"
          :class="cellClass(cell)"
          :title="cellTitle(cell)"
          :aria-hidden="cell.padding ? 'true' : undefined"
          :role="cell.padding ? undefined : 'gridcell'"
          :aria-label="cell.padding ? undefined : cellTitle(cell)"
        >
          {{ cell.day }}
        </span>
      </div>
    </div>
    <div class="calendar-legend">
      <span><i class="legend-square negative" />Perte</span>
      <span><i class="legend-square empty" />Sans trade</span>
      <span><i class="legend-square positive" />Gain</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import type { StatisticsPoint } from '@/types/statistics.types';

const props = defineProps<{
  days: StatisticsPoint[];
  currency: string;
}>();

interface CalendarCell {
  key: string;
  day: string;
  value: number | null;
  tradeCount: number;
  padding?: boolean;
}

const weekdayLabels = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];
const performanceByDay = computed(() => new Map(props.days.map((day) => [day.dateKey, day])));

const cells = computed<CalendarCell[]>(() => {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - 89);
  const result: CalendarCell[] = [];
  for (let index = 0; index < (start.getDay() + 6) % 7; index += 1) {
    result.push({ key: `padding-${index}`, day: '', value: null, tradeCount: 0, padding: true });
  }
  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const performance = performanceByDay.value.get(key);
    result.push({
      key,
      day: String(date.getDate()),
      value: performance?.value ?? null,
      tradeCount: performance?.tradeCount ?? 0,
    });
  }
  return result;
});

function cellClass(cell: CalendarCell): string {
  if (cell.padding) {
    return 'calendar-padding';
  }
  if (cell.value === null) {
    return 'no-trades';
  }
  if (cell.value > 0) {
    return 'positive';
  }
  if (cell.value < 0) {
    return 'negative';
  }
  return 'break-even';
}

function cellTitle(cell: CalendarCell): string {
  if (cell.padding) {
    return '';
  }
  if (cell.value === null) {
    return `${cell.key} · aucun trade clôturé`;
  }
  const formatted = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: props.currency,
  }).format(cell.value);
  return `${cell.key} · ${cell.tradeCount} trade(s) clôturé(s) · ${formatted}`;
}
</script>

<style scoped>
.calendar-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  background: var(--jt-surface);
}

.section-heading h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 1rem;
}

.section-heading p {
  margin: 5px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.8rem;
}

.calendar-scroll {
  overflow-x: auto;
  margin-top: 16px;
  padding-bottom: 4px;
}

.calendar-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, 27px);
  grid-auto-columns: 27px;
  gap: 5px;
  width: max-content;
}

.weekday,
.day-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--jt-text-secondary);
  font-size: 0.65rem;
}

.day-cell {
  border-radius: 6px;
  color: #dbe4ef;
  font-size: 0.68rem;
}

.calendar-padding {
  visibility: hidden;
}

.no-trades {
  background: rgba(148, 163, 184, 0.08);
  color: var(--jt-text-muted);
}

.positive {
  background: rgba(34, 197, 94, 0.72);
}

.negative {
  background: rgba(239, 68, 68, 0.72);
}

.break-even {
  background: rgba(100, 116, 139, 0.58);
}

.calendar-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 12px;
  color: var(--jt-text-secondary);
  font-size: 0.72rem;
}

.calendar-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-square {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.legend-square.empty {
  background: rgba(148, 163, 184, 0.18);
}
</style>
