<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Tableau de bord</ion-title>
        <ion-buttons slot="end">
          <ion-button :disabled="dashboardLoading" @click="loadDashboard">Actualiser</ion-button>
          <ion-button :disabled="authLoading" @click="handleLogout">Déconnexion</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding dashboard-content">
      <div class="dashboard-container">
        <div class="dashboard-header">
          <div>
            <p class="eyebrow">JOURNAL TRADING</p>
            <h1>Performance</h1>
          </div>
          <ion-button router-link="/trades/new" size="small" class="add-trade-btn">
            + Ajouter un trade
          </ion-button>
        </div>

        <PeriodSelector
          :model-value="period"
          :custom-range="customRange"
          @update:model-value="setPeriod"
          @update:custom-range="setCustomRange"
        />

        <div v-if="dashboardLoading && !loaded" class="state-box">
          <ion-spinner name="crescent" />
          <p>Chargement de vos données...</p>
        </div>

        <div v-else-if="dashboardError" class="state-box error-box" role="alert">
          <p>{{ dashboardError }}</p>
          <ion-button size="small" @click="loadDashboard">Réessayer</ion-button>
        </div>

        <template v-else>
          <div v-if="!hasTrades" class="empty-banner">
            <h2>Aucune donnée pour le moment</h2>
            <p>Enregistrez vos transactions pour suivre votre capital, vos gains et vos statistiques.</p>
            <ion-button router-link="/trades/new" expand="block">Ajouter une transaction</ion-button>
          </div>

          <div class="metrics-grid">
            <CapitalCard
              :initial-capital="metrics.initialCapital"
              :current-capital="metrics.currentCapital"
              :currency="metrics.currency"
            />
            <ProfitLossCard
              :net-profit="metrics.netProfit"
              :total-profit="metrics.totalProfit"
              :total-loss="metrics.totalLoss"
              :currency="metrics.currency"
            />
            <WinRateCard
              :win-rate="metrics.winRate"
              :winning-trades-count="metrics.winningTradesCount"
              :closed-trades-count="metrics.closedTradesCount"
            />
            <TradeCountCard
              :closed-trades-count="metrics.closedTradesCount"
              :winning-trades-count="metrics.winningTradesCount"
              :losing-trades-count="metrics.losingTradesCount"
              :break-even-trades-count="metrics.breakEvenTradesCount"
            />
          </div>

          <EquityChart :points="metrics.equityCurve" :currency="metrics.currency" />

          <RecentTrades :trades="metrics.recentTrades" :currency="metrics.currency" />
        </template>

        <p v-if="logoutError" class="error-message" role="alert">{{ logoutError }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonSpinner,
  IonTitle,
  IonToolbar,
  onIonViewWillEnter,
  useIonRouter,
} from '@ionic/vue';
import { useRouter } from 'vue-router';

import CapitalCard from '@/components/dashboard/CapitalCard.vue';
import EquityChart from '@/components/dashboard/EquityChart.vue';
import PeriodSelector from '@/components/dashboard/PeriodSelector.vue';
import ProfitLossCard from '@/components/dashboard/ProfitLossCard.vue';
import RecentTrades from '@/components/dashboard/RecentTrades.vue';
import TradeCountCard from '@/components/dashboard/TradeCountCard.vue';
import WinRateCard from '@/components/dashboard/WinRateCard.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { useDashboard } from '@/composables/dashboard/useDashboard';
import { getAuthErrorMessage } from '@/services/auth/authService';

const router = useRouter();
let ionRouter: ReturnType<typeof useIonRouter> | null = null;
try {
  ionRouter = useIonRouter();
} catch {
  // Allows mounting DashboardPage in isolated unit tests without Ionic router injection.
}

const authLoading = ref(false);
const logoutError = ref('');
const { signOutUser } = useAuth();
const {
  period,
  customRange,
  loading: dashboardLoading,
  errorMessage: dashboardError,
  loaded,
  hasTrades,
  metrics,
  loadDashboard,
  setPeriod,
  setCustomRange,
} = useDashboard();

onIonViewWillEnter(() => {
  void loadDashboard();
});

async function handleLogout() {
  authLoading.value = true;
  logoutError.value = '';
  try {
    await signOutUser();
    if (ionRouter) {
      ionRouter.navigate('/login', 'root', 'replace');
    } else {
      await router.replace({ name: 'login' });
    }
  } catch (error) {
    logoutError.value = getAuthErrorMessage(error);
  } finally {
    authLoading.value = false;
  }
}
</script>

<style scoped>
.dashboard-content {
  --background: #0b1120;
}

.dashboard-container {
  max-width: 960px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 24px;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.eyebrow {
  margin: 0;
  color: var(--ion-color-primary);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.dashboard-header h1 {
  margin: 2px 0 0;
  font-size: 1.5rem;
  font-weight: 800;
  color: #f8fafc;
}

.add-trade-btn {
  --background: #d4ff5a;
  --color: #0b1120;
  --border-radius: 999px;
  font-weight: 700;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

@media (max-width: 480px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}

.state-box,
.empty-banner {
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 20px;
  text-align: center;
  color: #94a3b8;
}

.empty-banner h2 {
  margin: 0 0 6px;
  color: #f8fafc;
  font-size: 1.1rem;
}

.empty-banner p {
  margin: 0 0 14px;
  font-size: 0.88rem;
}

.error-box,
.error-message {
  color: var(--ion-color-danger);
}
</style>
