<template>
  <section class="chart-card">
    <div class="chart-header">
      <div>
        <h2>Évolution du capital</h2>
        <p>Trades clôturés · {{ periodLabel }}</p>
      </div>
    </div>

    <div v-if="points.length < 2" class="empty-chart">
      <p>Ajoutez des trades clôturés pour afficher votre courbe de capital.</p>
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
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from 'chart.js';
import { computed } from 'vue';
import { Line } from 'vue-chartjs';

import type { EquityPoint } from '@/types/dashboard/dashboard.types';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

const props = defineProps<{
  points: EquityPoint[];
  currency: string;
  periodLabel: string;
}>();

function themeColor(variable: string): string {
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
        pointBackgroundColor: accent,
        fill: true,
        tension: 0.32,
      },
    ],
  };
});

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: {
    intersect: false,
    mode: 'index',
  },
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      backgroundColor: themeColor('--jt-surface-elevated'),
      titleColor: themeColor('--jt-text-primary'),
      bodyColor: themeColor('--jt-accent'),
      borderColor: themeColor('--jt-border'),
      borderWidth: 1,
      padding: 10,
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
        display: false,
      },
      border: {
        display: false,
      },
      ticks: {
        color: themeColor('--jt-text-muted'),
        maxTicksLimit: 5,
        maxRotation: 0,
      },
    },
    y: {
      grid: {
        color: themeColor('--jt-border'),
      },
      border: {
        display: false,
      },
      ticks: {
        color: themeColor('--jt-text-muted'),
        maxTicksLimit: 5,
      },
    },
  },
}));
</script>

<style scoped>
.chart-card {
  padding: 18px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-xl);
  background: var(--jt-surface);
}

.chart-header h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 0.98rem;
  font-weight: 680;
}

.chart-header p {
  margin: 5px 0 16px;
  color: var(--jt-text-muted);
  font-size: 0.76rem;
}

.chart-wrapper {
  height: 210px;
}

.empty-chart {
  display: grid;
  min-height: 150px;
  place-items: center;
  padding: 20px;
  color: var(--jt-text-muted);
  font-size: 0.82rem;
  text-align: center;
}

.empty-chart p {
  max-width: 260px;
  margin: 0;
}

@media (min-width: 700px) {
  .chart-card {
    padding: 22px;
  }

  .chart-wrapper {
    height: 260px;
  }
}
</style>
