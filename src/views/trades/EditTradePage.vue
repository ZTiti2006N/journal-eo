<template>
  <ion-page>
    <AppHeader title="Modifier la transaction">
      <template #start>
        <ion-back-button :default-href="accountPath(`trades/${tradeId}`)" />
      </template>
    </AppHeader>

    <ion-content class="ion-padding page-content">
      <div class="page-container">
        <div v-if="loading && !trade" class="state-box">
          <ion-spinner name="crescent" />
        </div>
        <p v-else-if="errorMessage" class="error-text" role="alert">{{ errorMessage }}</p>
        <TradeForm
          v-else-if="trade"
          :initial-trade="trade"
          :loading="saving"
          :currency="currency"
          submit-label="Mettre à jour"
          @submit="handleUpdate"
        />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonBackButton, IonContent, IonPage, IonSpinner } from '@ionic/vue';
import { useRoute, useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import TradeForm from '@/components/trades/TradeForm.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { getTradeById, updateTrade } from '@/services/trades/tradeService';
import { getTradingAccount } from '@/services/tradingAccountService';
import type { TradeInput, TradeRecord } from '@/types/trades/trade.types';

const route = useRoute();
const router = useRouter();
const { user } = useAuth();

const tradeId = computed(() => String(route.params.id ?? ''));
const accountId = computed(() => String(route.params.accountId ?? ''));
const trade = ref<TradeRecord | null>(null);
const currency = ref('USD');
const loading = ref(false);
const saving = ref(false);
const errorMessage = ref('');

async function loadTrade(): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || !tradeId.value || !accountId.value) {
    trade.value = null;
    errorMessage.value = 'Transaction introuvable.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  try {
    const [account, loadedTrade] = await Promise.all([
      getTradingAccount(uid, accountId.value),
      getTradeById(uid, accountId.value, tradeId.value),
    ]);
    if (!account || !loadedTrade) {
      trade.value = null;
      errorMessage.value = 'Transaction introuvable.';
    } else {
      currency.value = account.currency;
      trade.value = loadedTrade;
    }
  } catch {
    errorMessage.value = 'Impossible de charger la transaction.';
  } finally {
    loading.value = false;
  }
}

watch([tradeId, accountId], () => void loadTrade(), { immediate: true });

async function handleUpdate(payload: TradeInput) {
  const uid = user.value?.uid;
  if (!uid || !tradeId.value || !accountId.value) {
    return;
  }

  saving.value = true;
  errorMessage.value = '';
  try {
    await updateTrade(uid, accountId.value, tradeId.value, payload);
    await router.replace(accountPath(`trades/${encodeURIComponent(tradeId.value)}`));
  } catch {
    errorMessage.value = 'Impossible de mettre à jour la transaction.';
  } finally {
    saving.value = false;
  }
}

function accountPath(path: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${path}`;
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

.state-box {
  text-align: center;
  padding: 24px;
}

.error-text {
  color: var(--ion-color-danger);
}
</style>
