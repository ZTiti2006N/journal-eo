<template>
  <ion-page>
    <AppHeader title="Mes comptes de trading" />

    <ion-content class="ion-padding accounts-content">
      <main class="accounts-container">
        <header class="page-heading">
          <div>
            <p class="eyebrow">ESPACE DE TRADING</p>
            <h1>Mes sous-comptes</h1>
            <p class="subtitle">Choisissez un compte pour consulter ses trades et ses performances.</p>
          </div>
        </header>

        <div v-if="loading" class="state-card" role="status">
          <ion-spinner name="crescent" />
          <p>Chargement de vos comptes...</p>
        </div>

        <div v-else-if="errorMessage" class="state-card error-card" role="alert">
          <p>{{ errorMessage }}</p>
          <ion-button size="small" @click="loadAccounts">Réessayer</ion-button>
        </div>

        <section v-else-if="accounts.length" class="account-list" aria-label="Comptes de trading">
          <button
            v-for="account in accounts"
            :key="account.id"
            class="account-card"
            type="button"
            @click="openAccount(account.id)"
          >
            <span class="account-heading">
              <span class="broker-name">{{ account.brokerName }}</span>
              <span class="account-type">{{ accountTypeLabel(account.accountType) }}</span>
            </span>
            <span class="account-number">Compte #{{ account.accountNumber }}</span>
            <span class="capital-grid">
              <span>
                <small>Capital initial</small>
                <strong>{{ formatMoney(account.initialCapital, account.currency) }}</strong>
              </span>
              <span>
                <small>Capital actuel</small>
                <strong>{{ formatMoney(account.currentCapital, account.currency) }}</strong>
              </span>
            </span>
            <span class="open-label">Ouvrir le dashboard <ion-icon :icon="chevronForwardOutline" /></span>
          </button>
        </section>

        <section v-else class="empty-state">
          <div class="empty-icon"><ion-icon :icon="walletOutline" /></div>
          <h2>Bienvenue dans votre espace de trading</h2>
          <p>Vous n’avez pas encore de compte. Cliquez sur + pour commencer.</p>
          <ion-button router-link="/accounts/new">Créer mon premier compte</ion-button>
        </section>
      </main>

      <ion-fab slot="fixed" vertical="bottom" horizontal="end">
        <ion-fab-button router-link="/accounts/new" aria-label="Ajouter un sous-compte">
          <ion-icon :icon="addOutline" />
        </ion-fab-button>
      </ion-fab>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonPage,
  IonSpinner,
  onIonViewWillEnter,
} from '@ionic/vue';
import { addOutline, chevronForwardOutline, walletOutline } from 'ionicons/icons';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { listTradingAccounts } from '@/services/tradingAccountService';
import type { TradingAccount, TradingAccountType } from '@/types/trading-account.types';

const router = useRouter();
const { user } = useAuth();
const accounts = ref<TradingAccount[]>([]);
const loading = ref(false);
const errorMessage = ref('');

async function loadAccounts(): Promise<void> {
  const uid = user.value?.uid;
  if (!uid) {
    accounts.value = [];
    errorMessage.value = 'Utilisateur non authentifié.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    accounts.value = await listTradingAccounts(uid);
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    if (code === 'failed-precondition') {
      errorMessage.value =
        'Un index Firestore manque. Votre sous-compte a peut-être été enregistré, mais ne peut pas encore être affiché. Déployez firestore.indexes.json puis réessayez.';
    } else {
      errorMessage.value = code
        ? `Impossible de charger les comptes (${code}).`
        : 'Impossible de charger les comptes. Vérifiez votre connexion puis réessayez.';
    }
  } finally {
    loading.value = false;
  }
}

function openAccount(accountId: string): void {
  void router.push(`/accounts/${encodeURIComponent(accountId)}/dashboard`);
}

function accountTypeLabel(accountType: TradingAccountType): string {
  return accountType === 'propfirm' ? 'Propfirm' : 'Compte propre';
}

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

onIonViewWillEnter(() => {
  void loadAccounts();
});
</script>

<style scoped>
.accounts-content {
  --background: var(--jt-background);
}

.accounts-container {
  display: flex;
  width: min(100%, 980px);
  flex-direction: column;
  gap: 20px;
  margin: 0 auto;
  padding: 8px 0 100px;
}

.page-heading {
  padding: 4px 2px;
}

.eyebrow {
  margin: 0 0 7px;
  color: var(--jt-accent);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

h1 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: clamp(1.5rem, 6vw, 2rem);
  font-weight: 750;
}

.subtitle {
  margin: 8px 0 0;
  color: var(--jt-text-secondary);
  font-size: 0.86rem;
  line-height: 1.5;
}

.account-list {
  display: grid;
  gap: 14px;
}

.account-card,
.state-card,
.empty-state {
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
}

.account-card {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    transform 0.2s ease;
}

.account-card:hover,
.account-card:focus-visible {
  border-color: var(--jt-accent);
}

.account-card:focus-visible {
  outline: 2px solid var(--jt-accent);
  outline-offset: 3px;
}

.account-heading,
.capital-grid,
.capital-grid > span {
  display: flex;
}

.account-heading {
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.broker-name {
  color: var(--jt-text-primary);
  font-size: 1.05rem;
  font-weight: 700;
}

.account-type {
  padding: 5px 9px;
  border-radius: 999px;
  background: var(--jt-accent-soft);
  color: var(--jt-accent);
  font-size: 0.7rem;
  font-weight: 650;
}

.account-number {
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.capital-grid {
  flex-wrap: wrap;
  gap: 22px;
  padding: 13px 0;
  border-top: 1px solid var(--jt-border);
  border-bottom: 1px solid var(--jt-border);
}

.capital-grid > span {
  min-width: 130px;
  flex: 1;
  flex-direction: column;
  gap: 5px;
}

.capital-grid small {
  color: var(--jt-text-muted);
  font-size: 0.72rem;
}

.capital-grid strong {
  color: var(--jt-text-primary);
  font-size: 0.94rem;
  font-variant-numeric: tabular-nums;
}

.open-label {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  color: var(--jt-accent);
  font-size: 0.75rem;
  font-weight: 650;
}

.state-card,
.empty-state {
  display: flex;
  min-height: 190px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  color: var(--jt-text-secondary);
  text-align: center;
}

.state-card p,
.empty-state p {
  margin: 0;
  line-height: 1.5;
}

.error-card {
  color: var(--jt-loss);
}

.empty-icon {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  border-radius: 50%;
  background: var(--jt-accent-soft);
  color: var(--jt-accent);
  font-size: 1.7rem;
}

.empty-state h2 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: 1.05rem;
}

@media (min-width: 680px) {
  .account-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
