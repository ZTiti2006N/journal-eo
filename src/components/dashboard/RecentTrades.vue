<template>
  <section class="recent-card">
    <div class="recent-header">
      <h2>Derniers trades</h2>
      <ion-button fill="clear" size="small" router-link="/trades">Voir tout</ion-button>
    </div>

    <div v-if="trades.length === 0" class="empty-state">
      <p>Aucune transaction enregistrée pour cette période.</p>
      <ion-button router-link="/trades/new" size="small">Ajouter une transaction</ion-button>
    </div>

    <ul v-else class="trade-list">
      <li v-for="trade in trades" :key="trade.id">
        <button type="button" class="trade-row" @click="openTrade(trade.id)">
          <div class="trade-left">
            <div class="trade-title">
              <span class="symbol">{{ trade.symbol }}</span>
              <span class="direction-badge" :class="trade.type.toLowerCase()">{{ trade.type }}</span>
            </div>
            <p class="trade-meta">{{ formatDate(trade.openedAt) }} · {{ trade.lotSize }} lot(s)</p>
          </div>

          <div class="trade-right">
            <span class="profit" :class="profitClass(trade)">
              {{ formatSignedMoney(trade.profit) }}
            </span>
            <span class="result-label">{{ resultLabel(trade.result) }}</span>
          </div>
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { IonButton } from '@ionic/vue';
import { useRouter } from 'vue-router';

import type { DashboardTrade } from '@/types/dashboard/dashboard.types';
import type { TradeResult } from '@/types/trade.types';

const props = defineProps<{
  trades: DashboardTrade[];
  currency: string;
}>();

const router = useRouter();

function openTrade(id: string) {
  router.push(`/trades/${id}`);
}

function formatDate(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
    });
  }
  return 'Date inconnue';
}

function formatSignedMoney(amount: number): string {
  const formatted = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: props.currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  if (amount > 0) {
    return `+${formatted}`;
  }
  if (amount < 0) {
    return `-${formatted}`;
  }
  return formatted;
}

function profitClass(trade: DashboardTrade): string {
  if (trade.result === 'OPEN') {
    return 'neutral';
  }
  if (trade.profit > 0) {
    return 'positive';
  }
  if (trade.profit < 0) {
    return 'negative';
  }
  return 'neutral';
}

function resultLabel(result: TradeResult): string {
  switch (result) {
    case 'WIN':
      return 'Gagnant';
    case 'LOSS':
      return 'Perdant';
    case 'BREAK_EVEN':
      return 'Break-even';
    case 'OPEN':
      return 'Ouvert';
  }
}
</script>

<style scoped>
.recent-card {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 16px;
}

.recent-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.recent-header h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #f8fafc;
}

.empty-state {
  text-align: center;
  padding: 20px 8px;
  color: #94a3b8;
  font-size: 0.88rem;
}

.trade-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.trade-row {
  width: 100%;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  padding: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: left;
  cursor: pointer;
}

.trade-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.symbol {
  font-weight: 700;
  color: #f8fafc;
  font-size: 0.95rem;
}

.direction-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
}

.direction-badge.buy {
  background: rgba(34, 197, 94, 0.16);
  color: #22c55e;
}

.direction-badge.sell {
  background: rgba(239, 68, 68, 0.16);
  color: #ef4444;
}

.trade-meta {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.trade-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.profit {
  font-weight: 700;
  font-size: 0.95rem;
}

.profit.positive {
  color: #22c55e;
}

.profit.negative {
  color: #ef4444;
}

.profit.neutral {
  color: #94a3b8;
}

.result-label {
  font-size: 0.75rem;
  color: #94a3b8;
}
</style>
