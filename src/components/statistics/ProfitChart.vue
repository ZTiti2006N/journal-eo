<template>
  <section class="chart-card">
    <div class="chart-heading">
      <div>
        <h2>Profit / perte journalier</h2>
        <p>Résultat réalisé regroupé par date de clôture.</p>
      </div>
    </div>
    <div v-if="points.length === 0" class="empty-state">Aucune performance journalière disponible.</div>
    <div v-else class="chart-wrapper">
      <Bar :data="chartData" :options="chartOptions" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { computed } from 'vue';
import { Bar } from 'vue-chartjs';

import { useTheme } from '@/composables/useTheme';
import type { StatisticsPoint } from '@/types/statistics.types';

ChartJS.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const props = defineProps<{
  points: StatisticsPoint[];
  currency: string;
}>();

const { theme } = useTheme();

function themeColor(variable: string): string {
  void theme.value;
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}

const chartData = computed(() => ({
  labels: props.points.map((point) => point.label),
  datasets: [
    {
      label: 'Profit / perte',
      data: props.points.map((point) => point.value),
      backgroundColor: props.points.map((point) => (point.value >= 0 ? '#22c55e' : '#ef4444')),
      borderRadius: 4,
      maxBarThickness: 24,
    },
  ],
}));

const chartOptions = computed<ChartOptions<'bar'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (context) => {
          const value = typeof context.parsed.y === 'number' ? context.parsed.y : 0;
          return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: props.currency }).format(value);
        },
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: themeColor('--jt-text-muted'), maxTicksLimit: 8, maxRotation: 0 },
    },
    y: {
      grid: { color: themeColor('--jt-border') },
      ticks: {
        color: themeColor('--jt-text-muted'),
        callback: (value) =>
          new Intl.NumberFormat('fr-FR', {
            notation: 'compact',
            maximumFractionDigits: 1,
          }).format(Number(value)),
      },
    },
  },
}));
</script>

<style scoped>
.chart-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  background: var(--jt-surface);
}

.chart-heading h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 1rem;
}

.chart-heading p,
.empty-state {
  margin: 5px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.8rem;
}

.chart-wrapper {
  height: 245px;
  margin-top: 12px;
}
</style>
