<template>
  <section class="performance-card">
    <div class="section-heading">
      <div>
        <h2>Performance par stratégie</h2>
        <p>Résultats regroupés par nom de stratégie.</p>
      </div>
    </div>
    <p v-if="strategies.length === 0" class="empty-state">Aucun trade clôturé à analyser.</p>
    <div v-else class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Stratégie</th>
            <th>Trades</th>
            <th>Win rate</th>
            <th>Profit net</th>
            <th>Profit factor</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="strategy in strategies" :key="strategy.name">
            <th scope="row">{{ strategy.name }}</th>
            <td>{{ strategy.tradeCount }}</td>
            <td>{{ formatPercent(strategy.winRate) }}</td>
            <td :class="profitClass(strategy.netProfit)">{{ formatSignedMoney(strategy.netProfit) }}</td>
            <td>{{ formatRatio(strategy.profitFactor) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { PerformanceBreakdown } from '@/types/statistics.types';

const props = defineProps<{
  strategies: PerformanceBreakdown[];
  currency: string;
}>();

function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(1)} %`;
}

function formatRatio(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

function formatSignedMoney(value: number): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: props.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
  return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
}

function profitClass(value: number): string {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
}
</script>

<style scoped>
.performance-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.85);
}

.section-heading h2 {
  margin: 0;
  color: #f8fafc;
  font-size: 1rem;
}

.section-heading p,
.empty-state {
  margin: 5px 0 0;
  color: #94a3b8;
  font-size: 0.8rem;
}

.table-scroll {
  overflow-x: auto;
  margin-top: 12px;
}

table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}

th,
td {
  padding: 10px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: #cbd5e1;
  font-size: 0.8rem;
  text-align: right;
}

thead th {
  color: #94a3b8;
  font-size: 0.72rem;
  font-weight: 600;
}

th:first-child,
tbody th {
  text-align: left;
}

tbody th {
  color: #f8fafc;
  font-weight: 600;
}

.positive {
  color: #22c55e;
}

.negative {
  color: #ef4444;
}

.neutral {
  color: #94a3b8;
}
</style>
