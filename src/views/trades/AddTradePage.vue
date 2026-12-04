<template>
  <ion-page>
    <AppHeader title="Nouvelle transaction">
      <template #start>
        <ion-back-button :default-href="accountPath('trades')" />
      </template>
    </AppHeader>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <div v-if="loadingAccount" class="state-box" role="status">
          <ion-spinner name="crescent" />
        </div>
        <p v-else-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
        <TradeForm
          v-else
          :loading="loading"
          :currency="currency"
          submit-label="Créer la transaction"
          @submit="handleCreate"
        />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonBackButton, IonContent, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import TradeForm from '@/components/trades/TradeForm.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { createTrade } from '@/services/trades/tradeService';
import { getTradingAccount } from '@/services/tradingAccountService';
import type { TradeInput } from '@/types/trades/trade.types';

const router = useRouter();
const route = useRoute();
const { user } = useAuth();
const accountId = String(route.params.accountId ?? '');
const loading = ref(false);
const loadingAccount = ref(true);
const currency = ref('USD');
const errorMessage = ref('');

async function loadAccount(): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || !accountId) {
    errorMessage.value = 'Sous-compte introuvable.';
    loadingAccount.value = false;
    return;
  }

  loadingAccount.value = true;
  errorMessage.value = '';
  try {
    const account = await getTradingAccount(uid, accountId);
    if (!account) {
      errorMessage.value = 'Sous-compte introuvable.';
      return;
    }
    currency.value = account.currency;
  } catch {
    errorMessage.value = 'Impossible de charger le sous-compte.';
  } finally {
    loadingAccount.value = false;
  }
}

async function handleCreate(payload: TradeInput) {
  if (loading.value) {
    return;
  }

  const uid = user.value?.uid;
  if (!uid || !accountId) {
    errorMessage.value = 'Utilisateur non authentifié.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const id = await createTrade(uid, accountId, payload);
    await router.replace(accountPath(`trades/${encodeURIComponent(id)}`));
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    errorMessage.value = code
      ? `Impossible d'enregistrer la transaction (${code}).`
      : "Impossible d'enregistrer la transaction.";
  } finally {
    loading.value = false;
  }
}

onIonViewWillEnter(() => {
  void loadAccount();
});

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId)}/${path}`;
}
</script>

<style scoped>
.page-content {
  --background: var(--jt-background);
}

.page-container {
  max-width: 720px;
  margin: 0 auto;
}

.error-text {
  color: var(--ion-color-danger);
  margin-bottom: 12px;
}
</style>
