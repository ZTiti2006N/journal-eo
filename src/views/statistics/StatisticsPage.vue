<template>
  <ion-page>
    <AppHeader title="Statistiques">
      <template #actions>
        <ion-button :disabled="loading" @click="loadStatistics">Actualiser</ion-button>
        <ion-button :router-link="accountPath('trades/new')">+ Trade</ion-button>
      </template>
    </AppHeader>

    <ion-content class="ion-padding statistics-content">
      <main class="statistics-container">
        <header class="page-heading">
          <div>
            <p class="eyebrow">ANALYSE DE PERFORMANCE</p>
            <h1>Statistiques de trading</h1>
            <p v-if="statistics" class="subtitle">
              Trades clôturés · Montants en {{ statistics.currency }} · Résultats regroupés par date de clôture
            </p>
          </div>
          <ion-button class="add-trade-button" :router-link="accountPath('trades/new')"> Ajouter un trade </ion-button>
        </header>

        <div v-if="loading && !statistics" class="state-card">
          <ion-spinner name="crescent" />
          <p>Calcul des statistiques...</p>
        </div>

        <div v-else-if="errorMessage && !statistics" class="state-card error-card" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button size="small" @click="loadStatistics">Réessayer</ion-button>
        </div>

        <template v-else-if="statistics">
          <div v-if="loading" class="refresh-status" role="status">
            <ion-spinner name="crescent" />
            <span>Actualisation des données...</span>
          </div>
          <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>

          <section class="primary-metrics" aria-label="Indicateurs principaux">
            <article class="metric-card">
              <span class="metric-label">Profit net</span>
              <strong class="metric-value" :class="profitClass(statistics.metrics.netProfit)">
                {{ formatSignedMoney(statistics.metrics.netProfit) }}
              </strong>
              <span class="metric-detail">
                +{{ formatMoney(statistics.metrics.grossProfit) }} gains · -{{
                  formatMoney(statistics.metrics.grossLoss)
                }}
                pertes
              </span>
            </article>
            <article class="metric-card">
              <span class="metric-label">Profit factor</span>
              <strong class="metric-value">{{ formatRatio(statistics.metrics.profitFactor) }}</strong>
              <span class="metric-detail">Profit brut / perte brute</span>
            </article>
            <article class="metric-card">
              <span class="metric-label">Win rate</span>
              <strong class="metric-value accent">{{ formatPercent(statistics.metrics.winRate) }}</strong>
              <span class="metric-detail">
                {{ statistics.metrics.wins }} gains / {{ statistics.metrics.losses }} pertes ·
                {{ statistics.metrics.breakEvens }} break-even
              </span>
            </article>
            <article class="metric-card">
              <span class="metric-label">Maximum drawdown</span>
              <strong class="metric-value negative">
                {{ formatPercent(statistics.metrics.maximumDrawdownPercent) }}
              </strong>
              <span class="metric-detail">{{ formatMoney(statistics.metrics.maximumDrawdown) }} depuis un pic</span>
            </article>
          </section>

          <EquityCurveChart :points="statistics.equityCurve" :currency="statistics.currency" />

          <section class="secondary-metrics" aria-label="Indicateurs détaillés">
            <article class="metric-card compact-card">
              <span class="metric-label">Trades clôturés</span>
              <strong class="metric-value">{{ statistics.metrics.tradeCount }}</strong>
              <span class="metric-detail">Les trades ouverts sont exclus</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Profit brut</span>
              <strong class="metric-value positive">{{ formatMoney(statistics.metrics.grossProfit) }}</strong>
              <span class="metric-detail">Somme des P/L positifs</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Perte brute</span>
              <strong class="metric-value negative">{{ formatMoney(statistics.metrics.grossLoss) }}</strong>
              <span class="metric-detail">Valeur absolue des P/L négatifs</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Capital actuel calculé</span>
              <strong class="metric-value">{{ formatMoney(statistics.currentCapital) }}</strong>
              <span class="metric-detail">Capital initial + profit net</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Gain moyen</span>
              <strong class="metric-value positive">{{ formatOptionalMoney(statistics.metrics.averageWin) }}</strong>
              <span class="metric-detail">Par trade gagnant</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Perte moyenne</span>
              <strong class="metric-value negative">
                {{ formatOptionalMoney(statistics.metrics.averageLoss, true) }}
              </strong>
              <span class="metric-detail">Montant moyen par trade perdant</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Risk / Reward moyen</span>
              <strong class="metric-value accent">{{ formatRatio(statistics.metrics.averageRiskReward) }}</strong>
              <span class="metric-detail">Gain moyen / perte moyenne</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Drawdown actuel</span>
              <strong class="metric-value negative">
                {{ formatPercent(statistics.metrics.currentDrawdownPercent) }}
              </strong>
              <span class="metric-detail">{{ formatMoney(statistics.metrics.currentDrawdown) }} depuis le pic</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Meilleur trade</span>
              <strong class="metric-value positive">
                {{ statistics.metrics.bestTrade ? formatSignedMoney(statistics.metrics.bestTrade.profit) : '—' }}
              </strong>
              <span class="metric-detail">{{ statistics.metrics.bestTrade?.symbol ?? 'Aucun trade' }}</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Pire trade</span>
              <strong class="metric-value negative">
                {{ statistics.metrics.worstTrade ? formatSignedMoney(statistics.metrics.worstTrade.profit) : '—' }}
              </strong>
              <span class="metric-detail">{{ statistics.metrics.worstTrade?.symbol ?? 'Aucun trade' }}</span>
            </article>
            <article class="metric-card compact-card">
              <span class="metric-label">Série actuelle</span>
              <strong class="metric-value" :class="streakClass(statistics.metrics.streaks.currentType)">
                {{ formatStreak(statistics.metrics.streaks.currentType, statistics.metrics.streaks.currentCount) }}
              </strong>
              <span class="metric-detail">
                Meilleures séries : {{ statistics.metrics.streaks.longestWin }} gains ·
                {{ statistics.metrics.streaks.longestLoss }} pertes
              </span>
            </article>
          </section>

          <section class="chart-grid" aria-label="Graphiques de performance">
            <WinRateChart :metrics="statistics.metrics" />
            <DrawdownChart :points="statistics.equityCurve" :currency="statistics.currency" />
            <ProfitChart :points="statistics.dailyPerformance" :currency="statistics.currency" />
            <MonthlyPerformance :months="statistics.monthlyPerformance" :currency="statistics.currency" />
          </section>

          <section class="breakdown-grid" aria-label="Analyses par stratégie et symbole">
            <StrategyPerformance :strategies="statistics.strategyPerformance" :currency="statistics.currency" />
            <SymbolPerformance :symbols="statistics.symbolPerformance" :currency="statistics.currency" />
          </section>

          <TradingCalendar :days="statistics.dailyPerformance" :currency="statistics.currency" />

          <p class="calculation-note">
            Le drawdown est la baisse entre un sommet de capital atteint et le capital après clôture d'un trade. Le
            pourcentage est calculé par rapport à ce sommet. Les break-even sont exclus du win rate.
          </p>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonButton, IonContent, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { useRoute } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import DrawdownChart from '@/components/statistics/DrawdownChart.vue';
import EquityCurveChart from '@/components/statistics/EquityCurveChart.vue';
import MonthlyPerformance from '@/components/statistics/MonthlyPerformance.vue';
import ProfitChart from '@/components/statistics/ProfitChart.vue';
import StrategyPerformance from '@/components/statistics/StrategyPerformance.vue';
import SymbolPerformance from '@/components/statistics/SymbolPerformance.vue';
import TradingCalendar from '@/components/statistics/TradingCalendar.vue';
import WinRateChart from '@/components/statistics/WinRateChart.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { fetchTradingAccountStatistics } from '@/services/statistics/statisticsService';
import type { TradeStatistics, TradeStreaks } from '@/types/statistics.types';

const { user } = useAuth();
const route = useRoute();
const accountId = computed(() => (typeof route.params.accountId === 'string' ? route.params.accountId : ''));
const statistics = ref<TradeStatistics | null>(null);
const loading = ref(false);
const errorMessage = ref('');
let requestVersion = 0;

async function loadStatistics(): Promise<void> {
  const version = ++requestVersion;
  const uid = user.value?.uid;
  if (!uid || !accountId.value) {
    statistics.value = null;
    loading.value = false;
    errorMessage.value = uid ? 'Sous-compte introuvable.' : 'Utilisateur non authentifié.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const result = await fetchTradingAccountStatistics(uid, accountId.value);
    if (version === requestVersion) {
      statistics.value = result;
    }
  } catch (error) {
    if (version === requestVersion) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      const message = error instanceof Error ? error.message : '';
      if (message.startsWith('statistics/invalid-trade')) {
        errorMessage.value = 'Une transaction clôturée contient une date, un P/L ou un résultat invalide.';
      } else if (message === 'statistics/invalid-currency') {
        errorMessage.value = 'La devise définie pour ce sous-compte n’est pas reconnue.';
      } else if (code === 'permission-denied') {
        errorMessage.value = 'Accès Firestore refusé. Vérifiez les règles de sécurité.';
      } else {
        errorMessage.value = code
          ? `Impossible de charger les statistiques (${code}).`
          : 'Impossible de charger les statistiques. Vérifiez votre connexion puis réessayez.';
      }
    }
  } finally {
    if (version === requestVersion) {
      loading.value = false;
    }
  }
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: statistics.value?.currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSignedMoney(value: number): string {
  const formatted = formatMoney(Math.abs(value));
  return value > 0 ? `+${formatted}` : value < 0 ? `-${formatted}` : formatted;
}

function formatOptionalMoney(value: number | null, negative = false): string {
  if (value === null) {
    return '—';
  }
  return negative ? `-${formatMoney(value)}` : formatMoney(value);
}

function formatPercent(value: number | null): string {
  return value === null ? '—' : `${value.toFixed(2)} %`;
}

function formatRatio(value: number | null): string {
  return value === null ? '—' : value.toFixed(2);
}

function profitClass(value: number): string {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
}

function streakClass(type: TradeStreaks['currentType']): string {
  return type === 'WIN' ? 'positive' : type === 'LOSS' ? 'negative' : 'neutral';
}

function formatStreak(type: TradeStreaks['currentType'], count: number): string {
  if (!type || count === 0) {
    return 'Aucune';
  }
  return `${count} ${type === 'WIN' ? 'gain(s)' : 'perte(s)'}`;
}

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${path}`;
}

onIonViewWillEnter(() => {
  void loadStatistics();
});
</script>

<style scoped>
.statistics-content {
  --background: var(--jt-background);
}

.statistics-container {
  display: flex;
  max-width: 1180px;
  flex-direction: column;
  gap: 16px;
  margin: 0 auto;
  padding-bottom: 28px;
}

.page-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.eyebrow {
  margin: 0;
  color: var(--ion-color-primary);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.page-heading h1 {
  margin: 3px 0 0;
  color: var(--jt-text-primary);
  font-size: 1.5rem;
  font-weight: 800;
}

.subtitle {
  margin: 5px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.8rem;
}

.add-trade-button {
  --background: var(--jt-accent);
  --color: var(--ion-color-primary-contrast);
  --border-radius: 999px;
  font-weight: 700;
}

.primary-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.secondary-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card,
.state-card {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-label {
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.metric-value {
  overflow: hidden;
  color: var(--jt-text-primary);
  font-size: clamp(1.05rem, 2vw, 1.5rem);
  font-weight: 750;
  text-overflow: ellipsis;
}

.compact-card .metric-value {
  font-size: 1.15rem;
}

.metric-detail {
  color: var(--jt-text-secondary);
  font-size: 0.72rem;
  line-height: 1.45;
}

.positive {
  color: var(--jt-profit);
}

.negative {
  color: var(--jt-loss);
}

.neutral {
  color: var(--jt-text-secondary);
}

.accent {
  color: var(--jt-accent);
}

.chart-grid,
.breakdown-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.state-card {
  display: grid;
  justify-items: center;
  gap: 10px;
  color: var(--jt-text-secondary);
  text-align: center;
}

.error-card,
.inline-error {
  color: var(--ion-color-danger);
}

.refresh-status {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--jt-text-secondary);
  font-size: 0.78rem;
}

.inline-error {
  margin: 0;
  font-size: 0.84rem;
}

.calculation-note {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
  line-height: 1.5;
}

@media (max-width: 860px) {
  .primary-metrics,
  .secondary-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .primary-metrics,
  .secondary-metrics,
  .chart-grid,
  .breakdown-grid {
    grid-template-columns: 1fr;
  }
}
</style>
