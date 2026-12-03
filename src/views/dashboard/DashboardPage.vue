<template>
  <ion-page>
    <AppHeader title="Dashboard du sous-compte">
      <template #actions>
        <ion-button
          class="refresh-action"
          fill="clear"
          :disabled="dashboardLoading"
          aria-label="Actualiser le tableau de bord"
          @click="loadDashboard"
        >
          <ion-icon :icon="refreshOutline" aria-hidden="true" />
        </ion-button>
      </template>
    </AppHeader>

    <ion-content class="ion-padding dashboard-content">
      <main class="dashboard-container">
        <header class="dashboard-intro">
          <div class="intro-copy">
            <p class="greeting">{{ greeting }}, {{ displayName }}</p>
            <h1>Dashboard</h1>
            <p class="current-date">{{ formattedToday }}</p>
          </div>
          <ion-button class="back-accounts-button" router-link="/dashboard" aria-label="Retour aux sous-comptes">
            <ion-icon :icon="arrowBackOutline" aria-hidden="true" />
            <span class="back-accounts-label">Retour</span>
          </ion-button>
        </header>

        <section class="period-section" aria-labelledby="performance-title">
          <div class="section-heading">
            <div>
              <h2 id="performance-title">Performance</h2>
              <p>{{ periodLabel }}</p>
            </div>
            <span v-if="dashboardLoading && loaded" class="updating-indicator" role="status"> Mise à jour </span>
          </div>

          <PeriodSelector
            :model-value="period"
            :custom-range="customRange"
            @update:model-value="setPeriod"
            @update:custom-range="setCustomRange"
          />
        </section>

        <div v-if="dashboardLoading && !loaded" class="state-box" role="status">
          <ion-spinner name="crescent" />
          <p>Chargement de vos données...</p>
        </div>

        <div v-else-if="dashboardError" class="state-box error-box" role="alert">
          <p>{{ dashboardError }}</p>
          <ion-button size="small" @click="loadDashboard">Réessayer</ion-button>
        </div>

        <template v-else>
          <CapitalCard
            :initial-capital="metrics.initialCapital"
            :current-capital="metrics.currentCapital"
            :net-profit="metrics.netProfit"
            :equity-curve="metrics.equityCurve"
            :currency="metrics.currency"
            :period-label="periodLabel"
          />

          <section class="metrics-grid" aria-label="Indicateurs de performance">
            <WinRateCard
              :win-rate="metrics.winRate"
              :winning-trades-count="metrics.winningTradesCount"
              :decisive-trades-count="metrics.decisiveTradesCount"
            />
            <TradeCountCard
              :closed-trades-count="metrics.closedTradesCount"
              :winning-trades-count="metrics.winningTradesCount"
              :losing-trades-count="metrics.losingTradesCount"
              :break-even-trades-count="metrics.breakEvenTradesCount"
            />
            <DashboardMetricCard
              label="Profit Factor"
              :value="formatProfitFactor(periodStatistics.metrics.profitFactor)"
              :icon="statsChartOutline"
              :tone="profitFactorTone"
            >
              <template #detail>Gains bruts / pertes brutes</template>
            </DashboardMetricCard>
            <DashboardMetricCard
              label="Drawdown maximal"
              :value="formatDrawdownPercent(periodStatistics.metrics.maximumDrawdownPercent)"
              :icon="trendingDownOutline"
              :tone="periodStatistics.metrics.maximumDrawdownPercent ? 'negative' : 'neutral'"
            >
              <template #detail> Perte max. {{ formatMoney(periodStatistics.metrics.maximumDrawdown) }} </template>
            </DashboardMetricCard>
          </section>

          <div v-if="!hasTrades" class="empty-banner">
            <div class="empty-copy">
              <h2>Votre journal commence ici</h2>
              <p>Ajoutez votre premier trade pour suivre votre capital et vos statistiques.</p>
            </div>
            <ion-button :router-link="accountPath('trades/new')" class="empty-cta">Ajouter un trade</ion-button>
          </div>

          <EquityChart :points="metrics.equityCurve" :currency="metrics.currency" :period-label="periodLabel" />

          <RecentTrades :trades="metrics.recentTrades" :currency="metrics.currency" :account-id="accountId" />
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonButton, IonContent, IonIcon, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { arrowBackOutline, refreshOutline, statsChartOutline, trendingDownOutline } from 'ionicons/icons';
import { useRoute } from 'vue-router';

import CapitalCard from '@/components/dashboard/CapitalCard.vue';
import DashboardMetricCard from '@/components/dashboard/DashboardMetricCard.vue';
import EquityChart from '@/components/dashboard/EquityChart.vue';
import PeriodSelector from '@/components/dashboard/PeriodSelector.vue';
import RecentTrades from '@/components/dashboard/RecentTrades.vue';
import TradeCountCard from '@/components/dashboard/TradeCountCard.vue';
import WinRateCard from '@/components/dashboard/WinRateCard.vue';
import AppHeader from '@/components/shared/AppHeader.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { useDashboard } from '@/composables/dashboard/useDashboard';
import type { DashboardPeriod } from '@/types/dashboard/dashboard.types';

const { user } = useAuth();
const route = useRoute();
const accountId = computed(() => (typeof route.params.accountId === 'string' ? route.params.accountId : ''));
const {
  period,
  customRange,
  loading: dashboardLoading,
  errorMessage: dashboardError,
  loaded,
  hasTrades,
  metrics,
  periodStatistics,
  loadDashboard,
  setPeriod,
  setCustomRange,
} = useDashboard(accountId);

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${path}`;
}

const displayName = computed(() => user.value?.displayName?.trim() || 'trader');
const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
});
const formattedToday = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
}).format(new Date());

const periodLabels: Record<DashboardPeriod, string> = {
  today: "Aujourd'hui",
  week: 'Cette semaine',
  month: 'Ce mois-ci',
  year: 'Cette année',
  all: 'Depuis le début',
  custom: 'Période personnalisée',
};

const periodLabel = computed(() => {
  if (period.value !== 'custom') return periodLabels[period.value];
  const { startDate, endDate } = customRange.value;
  if (!startDate || !endDate) return periodLabels.custom;

  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return periodLabels.custom;

  const dateFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
  return `Du ${dateFormatter.format(start)} au ${dateFormatter.format(end)}`;
});

const profitFactorTone = computed(() => {
  const value = periodStatistics.value.metrics.profitFactor;
  if (value === null) return 'neutral';
  return value >= 1 ? 'positive' : 'negative';
});

onIonViewWillEnter(() => {
  void loadDashboard();
});

function formatProfitFactor(value: number | null): string {
  if (value === null) return '—';
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
}

function formatDrawdownPercent(value: number | null): string {
  if (value === null) return '—';
  const formatted = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
  return value > 0 ? `-${formatted}%` : `${formatted}%`;
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: metrics.value.currency || 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
</script>

<style scoped>
.dashboard-content {
  --background: var(--jt-background);
}

.dashboard-container {
  display: flex;
  max-width: 1040px;
  flex-direction: column;
  gap: 18px;
  margin: 0 auto;
  padding-bottom: 28px;
}

.dashboard-intro {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  padding: 3px 1px 2px;
}

.intro-copy {
  min-width: 0;
}

.greeting {
  margin: 0 0 5px;
  color: var(--jt-text-secondary);
  font-size: 0.84rem;
  font-weight: 550;
}

.dashboard-intro h1 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: clamp(1.65rem, 7vw, 2rem);
  font-weight: 750;
  letter-spacing: -0.045em;
  line-height: 1.15;
}

.current-date {
  margin: 6px 0 0;
  color: var(--jt-text-muted);
  font-size: 0.76rem;
  text-transform: capitalize;
}

.back-accounts-button {
  min-height: 42px;
  flex: 0 0 auto;
  --background: var(--jt-accent);
  --background-hover: var(--ion-color-primary-shade);
  --color: var(--ion-color-primary-contrast);
  --border-radius: var(--jt-radius-md);
  --box-shadow: none;
  font-size: 0.78rem;
  font-weight: 700;
}

.back-accounts-button ion-icon {
  font-size: 1.1rem;
}

.period-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.section-heading h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 1rem;
  font-weight: 680;
}

.section-heading p {
  margin: 4px 0 0;
  color: var(--jt-text-muted);
  font-size: 0.75rem;
}

.updating-indicator {
  color: var(--jt-text-muted);
  font-size: 0.72rem;
}

.refresh-action {
  min-width: 44px;
  min-height: 44px;
  --color: var(--jt-text-secondary);
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.state-box,
.empty-banner {
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
  color: var(--jt-text-secondary);
}

.state-box {
  display: flex;
  min-height: 180px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 22px;
  text-align: center;
}

.state-box p {
  margin: 0;
  font-size: 0.88rem;
}

.error-box {
  color: var(--jt-loss);
}

.empty-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px;
}

.empty-copy h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 0.92rem;
  font-weight: 650;
}

.empty-copy p {
  margin: 5px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.76rem;
  line-height: 1.45;
}

.empty-cta {
  flex: 0 0 auto;
  --background: var(--jt-surface-elevated);
  --color: var(--jt-accent);
  --border-radius: var(--jt-radius-md);
  font-size: 0.75rem;
  font-weight: 650;
}

@media (max-width: 380px) {
  .dashboard-container {
    gap: 15px;
  }

  .back-accounts-button {
    width: 42px;
    --padding-start: 0;
    --padding-end: 0;
  }

  .back-accounts-label {
    display: none;
  }

  .metrics-grid {
    gap: 8px;
  }

  .empty-banner {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 340px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 850px) {
  .dashboard-container {
    gap: 20px;
  }

  .metrics-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
}
</style>
