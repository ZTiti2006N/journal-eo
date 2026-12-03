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

import type { EquityStatisticsPoint } from '@/types/statistics.types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, LineController, Filler, Tooltip);

const props = defineProps<{
  points: EquityStatisticsPoint[];
  currency: string;
}>();

const chartData = computed(() => ({
  labels: props.points.map((point) => point.label),
  datasets: [
    {
      label: 'Capital',
      data: props.points.map((point) => point.equity),
      borderColor: '#d4ff5a',
      backgroundColor: 'rgba(212, 255, 90, 0.12)',
      borderWidth: 2.5,
      pointRadius: 0,
      pointHoverRadius: 4,
      fill: true,
      tension: 0.22,
    },
  ],
}));

const chartOptions = computed<ChartOptions<'line'>>(() => ({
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
      ticks: { color: '#94a3b8', maxTicksLimit: 7, maxRotation: 0 },
    },
    y: {
      grid: { color: 'rgba(255, 255, 255, 0.06)' },
      ticks: {
        color: '#94a3b8',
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
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.85);
}

.chart-heading h2 {
  margin: 0;
  color: #f8fafc;
  font-size: 1rem;
}

.chart-heading p,
.empty-state {
  margin: 5px 0 0;
  color: #94a3b8;
  font-size: 0.8rem;
}

.chart-wrapper {
  height: 280px;
  margin-top: 12px;
}
</style>
