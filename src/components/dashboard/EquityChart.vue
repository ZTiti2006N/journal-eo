<template>
  <section class="chart-card">
    <div class="chart-header">
      <div>
        <h2>Courbe d'évolution du capital</h2>
        <p>Progression cumulée sur les trades clôturés</p>
      </div>
    </div>

    <div v-if="points.length === 0" class="empty-chart">
      <p>Aucun trade clôturé sur cette période pour tracer la courbe.</p>
    </div>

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
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { computed } from 'vue';
import { Line } from 'vue-chartjs';

import type { EquityPoint } from '@/types/dashboard/dashboard.types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const props = defineProps<{
  points: EquityPoint[];
  currency: string;
}>();

const chartData = computed(() => ({
  labels: props.points.map((point) => point.label),
  datasets: [
    {
      label: 'Capital',
      data: props.points.map((point) => point.equity),
      borderColor: '#d4ff5a',
      backgroundColor: 'rgba(212, 255, 90, 0.14)',
      borderWidth: 2.5,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: '#d4ff5a',
      fill: true,
      tension: 0.32,
    },
  ],
}));

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      backgroundColor: '#0f172a',
      titleColor: '#f8fafc',
      bodyColor: '#d4ff5a',
      borderColor: 'rgba(255, 255, 255, 0.12)',
      borderWidth: 1,
      callbacks: {
        label: (context) => {
          const value = typeof context.parsed.y === 'number' ? context.parsed.y : 0;
          return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: props.currency || 'USD',
          }).format(value);
        },
      },
    },
  },
  scales: {
    x: {
      grid: {
        color: 'rgba(255, 255, 255, 0.05)',
      },
      ticks: {
        color: '#94a3b8',
        maxTicksLimit: 6,
      },
    },
    y: {
      grid: {
        color: 'rgba(255, 255, 255, 0.06)',
      },
      ticks: {
        color: '#94a3b8',
      },
    },
  },
}));
</script>

<style scoped>
.chart-card {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 16px;
}

.chart-header h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #f8fafc;
}

.chart-header p {
  margin: 4px 0 14px;
  font-size: 0.8rem;
  color: #94a3b8;
}

.chart-wrapper {
  height: 220px;
}

.empty-chart {
  padding: 28px 12px;
  text-align: center;
  color: #94a3b8;
  font-size: 0.88rem;
}
</style>
