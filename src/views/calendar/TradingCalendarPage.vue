<template>
  <ion-page>
    <AppHeader title="Calendrier de trading">
      <template #actions>
        <ion-button :disabled="loading" aria-label="Actualiser le calendrier" @click="refresh"> Actualiser </ion-button>
      </template>
    </AppHeader>

    <ion-content class="ion-padding calendar-content">
      <main class="calendar-page">
        <header class="page-heading">
          <div>
            <p class="eyebrow">JOURNAL DE PERFORMANCE</p>
            <h1>Calendrier de trading</h1>
            <p class="subtitle">Vos résultats clôturés, regroupés selon votre heure locale.</p>
          </div>
          <div class="month-navigation" aria-label="Navigation entre les mois">
            <ion-button fill="clear" aria-label="Mois précédent" @click="previousMonth">
              <ion-icon slot="icon-only" :icon="chevronBackOutline" />
            </ion-button>
            <div class="month-title" aria-live="polite">{{ displayedMonthLabel }}</div>
            <ion-button fill="clear" aria-label="Mois suivant" :disabled="!canGoToNextMonth" @click="nextMonth">
              <ion-icon slot="icon-only" :icon="chevronForwardOutline" />
            </ion-button>
            <ion-button class="today-button" fill="outline" @click="goToToday">Aujourd’hui</ion-button>
          </div>
        </header>

        <div v-if="loading && !monthSummary" class="state-panel" role="status">
          <ion-spinner name="crescent" />
          <span>Chargement des trades du mois...</span>
        </div>

        <div v-else-if="errorMessage && !monthSummary" class="state-panel error-panel" role="alert">
          <span>{{ errorMessage }}</span>
          <ion-button size="small" @click="refresh">Réessayer</ion-button>
        </div>

        <template v-else-if="monthSummary">
          <div v-if="loading" class="refresh-indicator" role="status">
            <ion-spinner name="crescent" />
            <span>Actualisation...</span>
          </div>
          <p v-if="errorMessage" class="inline-error" role="alert">{{ errorMessage }}</p>

          <section class="month-overview" aria-label="Statistiques du mois">
            <div class="overview-item net-profit">
              <span>P&amp;L net</span>
              <strong :class="profitClass(monthSummary.netProfit)">{{
                formatSignedMoney(monthSummary.netProfit)
              }}</strong>
            </div>
            <div class="overview-item">
              <span>Trades clôturés</span>
              <strong>{{ monthSummary.tradeCount }}</strong>
            </div>
            <div class="overview-item">
              <span>Win rate</span>
              <strong>{{ formatPercent(monthSummary.winRate) }}</strong>
            </div>
            <div class="overview-item">
              <span>Jours positifs</span>
              <strong class="positive">{{ monthSummary.positiveDays }}</strong>
            </div>
            <div class="overview-item">
              <span>Jours négatifs</span>
              <strong class="negative">{{ monthSummary.negativeDays }}</strong>
            </div>
          </section>

          <TradingCalendar
            :month="displayedMonth"
            :month-label="displayedMonthLabel"
            :summary="monthSummary"
            :currency="currency"
            :selected-date-key="selectedDateKey"
            :today-date-key="todayDateKey"
            @select-day="selectDate"
          />

          <SelectedDayDetails
            :selected-date="selectedDate"
            :summary="selectedDaySummary"
            :currency="currency"
            @open-trade="openTrade"
          />

          <p class="calculation-note">
            Les gains et pertes sont calculés à partir des P&amp;L enregistrés. Les trades ouverts ne sont pas inclus ;
            le taux de réussite exclut les break-even.
          </p>
        </template>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonButton, IonContent, IonIcon, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import SelectedDayDetails from '@/components/calendar/SelectedDayDetails.vue';
import TradingCalendar from '@/components/calendar/TradingCalendar.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { useTradingCalendar } from '@/composables/calendar/useTradingCalendar';

const { user } = useAuth();
const router = useRouter();
const route = useRoute();
const accountId = computed(() => (typeof route.params.accountId === 'string' ? route.params.accountId : null));
const firstEnter = ref(true);
const {
  displayedMonth,
  displayedMonthLabel,
  selectedDate,
  selectedDateKey,
  selectedDaySummary,
  todayDateKey,
  monthSummary,
  currency,
  loading,
  errorMessage,
  canGoToNextMonth,
  previousMonth,
  nextMonth,
  goToToday,
  selectDate,
  refresh,
} = useTradingCalendar(
  computed(() => user.value?.uid ?? null),
  accountId,
);

onIonViewWillEnter(() => {
  if (firstEnter.value) {
    firstEnter.value = false;
    return;
  }
  void refresh();
});

function openTrade(tradeId: string): void {
  void router.push({ name: 'trade-detail', params: { accountId: accountId.value, id: tradeId } });
}

function formatSignedMoney(value: number): string {
  const formatted = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: currency.value }).format(value);
  return value > 0 ? `+${formatted}` : formatted;
}

function formatPercent(value: number | null): string {
  if (value === null) {
    return '—';
  }
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)} %`;
}

function profitClass(value: number): string {
  return value > 0 ? 'positive' : value < 0 ? 'negative' : 'neutral';
}
</script>

<style scoped>
.calendar-content {
  --background: var(--jt-background);
}

.calendar-page {
  display: grid;
  width: min(100%, 1120px);
  gap: 18px;
  margin: 0 auto;
  padding: 8px 0 28px;
}

.page-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}

.eyebrow {
  margin: 0 0 7px;
  color: var(--jt-text-muted);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

h1 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: clamp(1.45rem, 3vw, 2rem);
  font-weight: 700;
}

.subtitle {
  margin: 7px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.88rem;
}

.month-navigation {
  display: flex;
  align-items: center;
  gap: 4px;
}

.month-title {
  min-width: 145px;
  color: var(--jt-text-primary);
  font-size: 1rem;
  font-weight: 650;
  text-align: center;
  text-transform: capitalize;
}

.today-button {
  margin-left: 6px;
  font-size: 0.78rem;
}

.month-overview {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  overflow: hidden;
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  background: var(--jt-surface);
}

.overview-item {
  display: grid;
  min-width: 0;
  gap: 7px;
  padding: 16px;
  border-left: 1px solid var(--jt-border);
}

.overview-item:first-child {
  border-left: 0;
}

.overview-item span {
  overflow: hidden;
  color: var(--jt-text-secondary);
  font-size: 0.75rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.overview-item strong {
  overflow: hidden;
  color: var(--jt-text-primary);
  font-size: 1rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.overview-item strong.positive {
  color: var(--jt-profit);
}

.overview-item strong.negative {
  color: var(--jt-loss);
}

.overview-item strong.neutral {
  color: var(--jt-text-secondary);
}

.overview-item.net-profit strong {
  font-size: 1.08rem;
}

.state-panel {
  display: flex;
  min-height: 180px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  border: 1px solid var(--jt-border);
  border-radius: 16px;
  background: var(--jt-surface);
  color: var(--jt-text-secondary);
  text-align: center;
}

.error-panel {
  color: var(--jt-loss);
}

.refresh-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--jt-text-secondary);
  font-size: 0.78rem;
}

.inline-error {
  margin: 0;
  color: var(--jt-loss);
  font-size: 0.82rem;
}

.calculation-note {
  margin: 0;
  color: var(--jt-text-muted);
  font-size: 0.76rem;
  line-height: 1.5;
}

@media (max-width: 700px) {
  .page-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 14px;
  }

  .month-navigation {
    align-self: stretch;
    justify-content: center;
  }

  .month-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview-item {
    padding: 12px;
    border-left: 0;
    border-top: 1px solid var(--jt-border);
  }

  .overview-item:first-child,
  .overview-item:nth-child(2) {
    border-top: 0;
  }

  .overview-item:nth-child(even) {
    border-left: 1px solid var(--jt-border);
  }
}

@media (max-width: 420px) {
  .calendar-page {
    gap: 14px;
    padding-top: 4px;
  }

  .month-navigation {
    gap: 0;
  }

  .month-title {
    min-width: 120px;
    font-size: 0.92rem;
  }

  .today-button {
    margin-left: 2px;
    font-size: 0.72rem;
  }

  .overview-item strong,
  .overview-item.net-profit strong {
    font-size: 0.92rem;
  }
}
</style>
