<template>
  <section class="recent-card">
    <div class="recent-header">
      <h2>Derniers trades</h2>
      <ion-button fill="clear" size="small" :router-link="accountPath('trades')">Voir tout</ion-button>
    </div>

    <div v-if="trades.length === 0" class="empty-state">
      <p>Aucune transaction enregistrée pour cette période.</p>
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
              {{ trade.result === 'OPEN' ? '—' : formatSignedMoney(trade.profit) }}
            </span>
            <span class="result-label" :class="`result-${trade.result.toLowerCase()}`">
              {{ resultLabel(trade.result) }}
            </span>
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
  accountId: string;
}>();

const router = useRouter();

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(props.accountId)}/${path}`;
}

function openTrade(id: string) {
  router.push(accountPath(`trades/${encodeURIComponent(id)}`));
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
  padding: 18px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-xl);
  background: var(--jt-surface);
}

.recent-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.recent-header h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 0.98rem;
  font-weight: 680;
}

.empty-state {
  text-align: center;
  padding: 22px 8px;
  color: var(--jt-text-secondary);
  font-size: 0.84rem;
}

.trade-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.trade-row {
  width: 100%;
  min-height: 66px;
  background: transparent;
  border: 0;
  border-bottom: 1px solid var(--jt-border);
  border-radius: 0;
  padding: 10px 2px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  text-align: left;
  cursor: pointer;
}

.trade-list li:last-child .trade-row {
  border-bottom: 0;
}

.trade-row:focus-visible {
  outline: 2px solid var(--jt-accent);
  outline-offset: 2px;
  border-radius: var(--jt-radius-sm);
}

.trade-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.symbol {
  font-weight: 700;
  color: var(--jt-text-primary);
  font-size: 0.9rem;
}

.direction-badge {
  font-size: 0.7rem;
  font-weight: 700;
  padding: 3px 7px;
  border-radius: 999px;
}

.direction-badge.buy {
  background: var(--jt-profit-soft);
  color: var(--jt-profit);
}

.direction-badge.sell {
  background: var(--jt-loss-soft);
  color: var(--jt-loss);
}

.trade-meta {
  margin: 5px 0 0;
  font-size: 0.73rem;
  color: var(--jt-text-muted);
}

.trade-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  margin-left: 8px;
}

.profit {
  font-weight: 700;
  font-size: 0.84rem;
  white-space: nowrap;
}

.profit.positive {
  color: var(--jt-profit);
}

.profit.negative {
  color: var(--jt-loss);
}

.profit.neutral {
  color: var(--jt-text-secondary);
}

.result-label {
  font-size: 0.68rem;
  color: var(--jt-text-muted);
}

.result-win {
  color: var(--jt-profit);
}

.result-loss {
  color: var(--jt-loss);
}

@media (min-width: 700px) {
  .recent-card {
    padding: 22px;
  }

  .trade-row {
    min-height: 70px;
  }
}
</style>
