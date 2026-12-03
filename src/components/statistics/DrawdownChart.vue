<template>
  <section class="chart-card">
    <div class="chart-heading">
      <div>
        <h2>Drawdown</h2>
        <p>Baisse du capital depuis son précédent plus haut.</p>
      </div>
    </div>
    <div v-if="points.length === 0" class="empty-state">Aucun drawdown à afficher sans trade clôturé.</div>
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
      label: 'Drawdown (%)',
      data: props.points.map((point) => point.drawdownPercent),
      borderColor: '#ef4444',
      backgroundColor: 'rgba(239, 68, 68, 0.16)',
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4,
      fill: true,
      tension: 0.2,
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
          const index = context.dataIndex;
          const point = props.points[index];
          const percentage = typeof context.parsed.y === 'number' ? context.parsed.y : 0;
          const amount = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: props.currency }).format(
            point?.drawdown ?? 0,
          );
          return `${percentage.toFixed(2)} % (${amount})`;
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
      reverse: true,
      beginAtZero: true,
      grid: { color: 'rgba(255, 255, 255, 0.06)' },
      ticks: {
        color: '#94a3b8',
        callback: (value) => `${Number(value).toFixed(0)} %`,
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
  height: 220px;
  margin-top: 12px;
}
</style>
