<template>
  <div class="period-selector">
    <div class="period-chips" role="tablist" aria-label="Filtre de période">
      <button
        v-for="option in options"
        :key="option.value"
        type="button"
        role="tab"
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

const options: { value: DashboardPeriod; label: string }[] = [
  { value: 'today', label: "Aujourd'hui" },
  { value: 'week', label: 'Cette semaine' },
  { value: 'month', label: 'Ce mois' },
  { value: 'year', label: 'Cette année' },
  { value: 'all', label: 'Toute la période' },
  { value: 'custom', label: 'Personnalisée' },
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
  gap: 10px;
}

.period-chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}

.period-chips::-webkit-scrollbar {
  display: none;
}

.period-chip {
  flex: 0 0 auto;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #94a3b8;
  border-radius: 999px;
  padding: 7px 14px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.period-chip.active {
  background: #d4ff5a;
  border-color: #d4ff5a;
  color: #0b1120;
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
  color: #94a3b8;
}

.date-field input {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  color: #f8fafc;
  padding: 8px 10px;
  font-size: 0.85rem;
}
</style>
