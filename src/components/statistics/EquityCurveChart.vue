<template>
  <section class="chart-card">
    <div class="chart-heading">
      <div>
        <h2>Courbe de capital</h2>
        <p>Capital initial et évolution après chaque trade clôturé, en {{ currency }}.</p>
      </div>
    </div>
    <div v-if="points.length === 0" class="empty-state">Ajoutez des trades clôturés pour tracer le capital.</div>
    <div v-else class="chart-wrapper">
      <Line :data="chartData" :options="chartOptions" />
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { computed } from 'vue';
import { Line } from 'vue-chartjs';

import { useTheme } from '@/composables/useTheme';
import type { EquityStatisticsPoint } from '@/types/statistics.types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, LineController, Filler, Tooltip);

const props = defineProps<{
  points: EquityStatisticsPoint[];
  currency: string;
}>();

const { theme } = useTheme();

function themeColor(variable: string): string {
  void theme.value;
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}

const chartData = computed(() => {
  const accent = themeColor('--jt-accent');
  return {
    labels: props.points.map((point) => point.label),
    datasets: [
      {
        label: 'Capital',
        data: props.points.map((point) => point.equity),
        borderColor: accent,
        backgroundColor: themeColor('--jt-accent-soft'),
        borderWidth: 2.5,
        pointRadius: 0,
        pointHoverRadius: 4,
        fill: true,
        tension: 0.22,
      },
    ],
  };
});

const chartOptions = computed<ChartOptions<'line'>>(() => {
  return {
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
        ticks: { color: themeColor('--jt-text-muted'), maxTicksLimit: 7, maxRotation: 0 },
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
  };
});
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
  height: 280px;
  margin-top: 12px;
}
</style>
