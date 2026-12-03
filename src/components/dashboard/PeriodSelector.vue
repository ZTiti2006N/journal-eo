<template>
  <div class="period-selector">
    <div class="period-chips" role="tablist" aria-label="Filtre de période">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="tab"
        :aria-label="option.accessibleLabel"
        :aria-selected="modelValue === option.value"
        class="period-chip"
        :class="{ active: modelValue === option.value }"
        @click="selectPeriod(option.value)"
      >
        {{ option.label }}
      </button>
    </div>

    <div v-if="modelValue === 'custom'" class="custom-range">
      <label class="date-field">
        <span>Du</span>
        <input
          type="date"
          :value="customRange.startDate"
          @input="updateDate('startDate', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <label class="date-field">
        <span>Au</span>
        <input
          type="date"
          :value="customRange.endDate"
          @input="updateDate('endDate', ($event.target as HTMLInputElement).value)"
        />
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CustomDateRange, DashboardPeriod } from '@/types/dashboard/dashboard.types';

const props = defineProps<{
  modelValue: DashboardPeriod;
  customRange: CustomDateRange;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: DashboardPeriod];
  'update:customRange': [value: CustomDateRange];
}>();

const options: { value: DashboardPeriod; label: string; accessibleLabel: string }[] = [
  { value: 'today', label: '1J', accessibleLabel: "Aujourd'hui" },
  { value: 'week', label: '7J', accessibleLabel: 'Cette semaine' },
  { value: 'month', label: '1M', accessibleLabel: 'Ce mois' },
  { value: 'year', label: '1A', accessibleLabel: 'Cette année' },
  { value: 'all', label: 'Tout', accessibleLabel: 'Toute la période' },
  { value: 'custom', label: 'Perso', accessibleLabel: 'Période personnalisée' },
];

function selectPeriod(period: DashboardPeriod) {
  emit('update:modelValue', period);
}

function updateDate(field: keyof CustomDateRange, value: string) {
  emit('update:customRange', {
    ...props.customRange,
    [field]: value,
  });
}
</script>

<style scoped>
.period-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.period-chips {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 5px;
}

.period-chip {
  min-width: 0;
  min-height: 40px;
  padding: 6px 3px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-md);
  background: var(--jt-surface);
  color: var(--jt-text-secondary);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.period-chip.active {
  background: var(--jt-accent-soft);
  border-color: var(--jt-accent);
  color: var(--jt-accent);
}

.period-chip:focus-visible {
  outline: 2px solid var(--jt-accent);
  outline-offset: 2px;
}

.custom-range {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.date-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.78rem;
  color: var(--jt-text-secondary);
}

.date-field input {
  min-height: 42px;
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-md);
  color: var(--jt-text-primary);
  padding: 8px 10px;
  font-size: 0.85rem;
}

@media (max-width: 340px) {
  .period-chips {
    gap: 3px;
  }

  .period-chip {
    font-size: 0.7rem;
  }
}
</style>
