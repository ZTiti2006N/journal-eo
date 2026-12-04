<template>
  <section class="calendar-panel" aria-label="Calendrier mensuel des résultats de trading">
    <div class="calendar-legend" aria-label="Légende des résultats">
      <span><i class="legend-dot positive" />Journée positive</span>
      <span><i class="legend-dot negative" />Journée négative</span>
      <span><i class="legend-dot neutral" />Sans trade / équilibre</span>
    </div>

    <div class="weekday-grid" role="row">
      <span v-for="weekday in weekdays" :key="weekday" role="columnheader">{{ weekday }}</span>
    </div>
    <div class="calendar-grid" role="grid" :aria-label="`Mois ${monthLabel}`">
      <CalendarDayCell
        v-for="(cell, index) in cells"
        :key="cell.dateKey ?? `padding-${index}`"
        :cell="cell"
        :currency="currency"
        :selected-date-key="selectedDateKey"
        :today-date-key="todayDateKey"
        @select="emit('selectDay', $event)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

import CalendarDayCell from '@/components/calendar/CalendarDayCell.vue';
import type { CalendarDayCell as CalendarDayCellData, TradingMonthSummary } from '@/types/calendar/calendar.types';

const props = defineProps<{
  month: Date;
  monthLabel: string;
  summary: TradingMonthSummary;
  currency: string;
  selectedDateKey: string;
  todayDateKey: string;
}>();

const emit = defineEmits<{
  selectDay: [dateKey: string];
}>();

const weekdays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const cells = computed<CalendarDayCellData[]>(() => {
  const year = props.month.getFullYear();
  const month = props.month.getMonth();
  const firstWeekdayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekdayOffset + daysInMonth) / 7) * 7;

  return Array.from({ length: cellCount }, (_, index) => {
    const dayNumber = index - firstWeekdayOffset + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      return { dateKey: null, dayNumber: null, summary: null };
    }

    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
    return {
      dateKey,
      dayNumber,
      summary: props.summary.days[dateKey] ?? null,
    };
  });
});
</script>

<style scoped>
.calendar-panel {
  min-width: 0;
  padding: 18px;
  border: 1px solid rgba(148, 163, 184, 0.12);
  border-radius: 18px;
  background: var(--jt-surface);
}

.calendar-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 18px;
  margin-bottom: 16px;
  color: var(--jt-text-secondary);
  font-size: 0.76rem;
}

.calendar-legend span {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.legend-dot.positive {
  background: var(--jt-profit);
}

.legend-dot.negative {
  background: var(--jt-loss);
}

.legend-dot.neutral {
  background: var(--jt-text-muted);
}

.weekday-grid,
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 7px;
}

.weekday-grid {
  margin-bottom: 8px;
}

.weekday-grid span {
  padding: 4px 0;
  color: var(--jt-text-secondary);
  font-size: 0.73rem;
  font-weight: 600;
  text-align: center;
}

@media (max-width: 420px) {
  .calendar-panel {
    padding: 12px 9px;
    border-radius: 15px;
  }

  .calendar-legend {
    gap: 8px 12px;
    margin-bottom: 12px;
    font-size: 0.68rem;
  }

  .weekday-grid,
  .calendar-grid {
    gap: 4px;
  }

  .weekday-grid span {
    font-size: 0.66rem;
  }
}
</style>
