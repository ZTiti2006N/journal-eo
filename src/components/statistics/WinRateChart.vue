<template>
  <section class="chart-card">
    <div class="chart-heading">
      <div>
        <h2>Résultats des trades</h2>
        <p>Les break-even ne sont comptés ni comme gain ni comme perte.</p>
      </div>
    </div>

    <div v-if="metrics.tradeCount === 0" class="empty-state">Aucun trade clôturé à analyser.</div>
    <div v-else class="chart-layout">
      <div class="chart-wrapper">
        <Doughnut :data="chartData" :options="chartOptions" />
      </div>
      <ul class="legend-list">
        <li>
          <span class="dot win" />Gagnants <strong>{{ metrics.wins }}</strong>
        </li>
        <li>
          <span class="dot loss" />Perdants <strong>{{ metrics.losses }}</strong>
        </li>
        <li>
          <span class="dot break-even" />Break-even <strong>{{ metrics.breakEvens }}</strong>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ArcElement, Chart as ChartJS, DoughnutController, Legend, Tooltip, type ChartOptions } from 'chart.js';
import { computed } from 'vue';
import { Doughnut } from 'vue-chartjs';

import type { TradeStatisticsMetrics } from '@/types/statistics.types';

ChartJS.register(ArcElement, DoughnutController, Tooltip, Legend);

const props = defineProps<{
  metrics: Pick<TradeStatisticsMetrics, 'tradeCount' | 'wins' | 'losses' | 'breakEvens'>;
}>();

const chartData = computed(() => ({
  labels: ['Gagnants', 'Perdants', 'Break-even'],
  datasets: [
    {
      data: [props.metrics.wins, props.metrics.losses, props.metrics.breakEvens],
      backgroundColor: ['#22c55e', '#ef4444', '#64748b'],
      borderColor: '#0b1120',
      borderWidth: 3,
    },
  ],
}));

const chartOptions: ChartOptions<'doughnut'> = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: { display: false },
  },
};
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

.chart-layout {
  display: grid;
  grid-template-columns: minmax(100px, 1fr) minmax(130px, 1fr);
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.chart-wrapper {
  height: 170px;
}

.legend-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  color: #cbd5e1;
  font-size: 0.8rem;
  list-style: none;
}

.legend-list li {
  display: grid;
  grid-template-columns: 10px 1fr auto;
  align-items: center;
  gap: 7px;
}

.legend-list strong {
  color: #f8fafc;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.win {
  background: #22c55e;
}

.loss {
  background: #ef4444;
}

.break-even {
  background: #64748b;
}

@media (max-width: 420px) {
  .chart-layout {
    grid-template-columns: 1fr;
  }
}
</style>
