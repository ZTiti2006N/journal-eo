<template>
  <ion-page>
    <AppHeader title="Créer un sous-compte">
      <template #start>
        <ion-back-button default-href="/dashboard" />
      </template>
    </AppHeader>

    <ion-content class="ion-padding account-form-content">
      <main class="account-form-container">
        <p class="eyebrow">NOUVEAU SOUS-COMPTE</p>
        <h1>Ajoutez un compte de trading</h1>
        <p class="description">Les trades et les statistiques seront séparés pour chaque sous-compte.</p>

        <form class="account-form" @submit.prevent="saveAccount">
          <label class="field">
            <span>Numéro de compte <b aria-hidden="true">*</b></span>
            <input v-model="accountNumber" type="text" maxlength="50" autocomplete="off" required />
          </label>

          <label class="field">
            <span>Nom du broker <b aria-hidden="true">*</b></span>
            <select v-model="selectedBrokerOption" :disabled="brokersLoading" required>
              <option value="" disabled>
                {{ brokersLoading ? 'Chargement des brokers...' : 'Sélectionnez un broker' }}
              </option>
              <option v-for="broker in brokers" :key="broker" :value="broker">{{ broker }}</option>
              <option value="__custom__">Personnalisé (autre broker)...</option>
            </select>
          </label>

          <label v-if="selectedBrokerOption === '__custom__'" class="field">
            <span>Nom du broker personnalisé <b aria-hidden="true">*</b></span>
            <input v-model="customBrokerName" type="text" maxlength="100" placeholder="Ex. FTMO" required />
          </label>

          <fieldset class="field account-type-field">
            <legend>Type de compte <b aria-hidden="true">*</b></legend>
            <label>
              <input v-model="accountType" type="radio" value="propfirm" />
              <span>Propfirm</span>
            </label>
            <label>
              <input v-model="accountType" type="radio" value="personal" />
              <span>Compte propre</span>
            </label>
          </fieldset>

          <div class="field-grid">
            <label class="field">
              <span>Capital initial <b aria-hidden="true">*</b></span>
              <input
                v-model="initialCapital"
                type="number"
                min="0"
                step="any"
                inputmode="decimal"
                placeholder="10000"
                required
              />
            </label>

            <label class="field">
              <span>Devise <b aria-hidden="true">*</b></span>
              <select v-model="currency" required>
                <option value="EUR">EUR — Euro</option>
                <option value="USD">USD — Dollar américain</option>
                <option value="GBP">GBP — Livre sterling</option>
                <option value="MGA">MGA — Ariary malgache</option>
              </select>
            </label>
          </div>

          <p v-if="errorMessage" class="form-message" role="alert">{{ errorMessage }}</p>
          <ion-button type="submit" expand="block" :disabled="saving">
            <ion-spinner v-if="saving" name="crescent" />
            <span v-else>Enregistrer le compte</span>
          </ion-button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonBackButton, IonButton, IonContent, IonPage, IonSpinner } from '@ionic/vue';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { fetchFxBrokers } from '@/services/market/brokerService';
import { createTradingAccount } from '@/services/tradingAccountService';
import type { TradingAccountCurrency, TradingAccountType } from '@/types/trading-account.types';

const CUSTOM_BROKER_OPTION = '__custom__';

const router = useRouter();
const { user } = useAuth();
const accountNumber = ref('');
const brokers = ref<string[]>([]);
const brokersLoading = ref(false);
const selectedBrokerOption = ref('');
const customBrokerName = ref('');
const accountType = ref<TradingAccountType>('propfirm');
const initialCapital = ref('');
const currency = ref<TradingAccountCurrency>('EUR');
const saving = ref(false);
const errorMessage = ref('');

onMounted(async () => {
  brokersLoading.value = true;
  try {
    brokers.value = await fetchFxBrokers();
    if (brokers.value.length === 0) {
      selectedBrokerOption.value = CUSTOM_BROKER_OPTION;
    }
  } catch {
    selectedBrokerOption.value = CUSTOM_BROKER_OPTION;
  } finally {
    brokersLoading.value = false;
  }
});

async function saveAccount(): Promise<void> {
  if (saving.value) {
    return;
  }

  const uid = user.value?.uid;
  const amount = Number(initialCapital.value);
  const resolvedBrokerName =
    selectedBrokerOption.value === CUSTOM_BROKER_OPTION ? customBrokerName.value.trim() : selectedBrokerOption.value.trim();

  if (!uid) {
    errorMessage.value = 'Utilisateur non authentifié.';
    return;
  }
  if (!accountNumber.value.trim() || !resolvedBrokerName) {
    errorMessage.value = 'Le numéro de compte et le broker sont obligatoires.';
    return;
  }
  if (!Number.isFinite(amount) || amount < 0) {
    errorMessage.value = 'Le capital initial doit être un nombre positif ou nul.';
    return;
  }

  saving.value = true;
  errorMessage.value = '';
  try {
    await createTradingAccount(uid, {
      accountNumber: accountNumber.value,
      brokerName: resolvedBrokerName,
      accountType: accountType.value,
      initialCapital: amount,
      currency: currency.value,
    });
    await router.replace('/dashboard');
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    errorMessage.value = code
      ? `Impossible d’enregistrer le compte (${code}).`
      : 'Impossible d’enregistrer le compte. Vérifiez les informations puis réessayez.';
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.account-form-content {
  --background: var(--jt-background);
}

.account-form-container {
  width: min(100%, 620px);
  margin: 0 auto;
  padding: 10px 0 30px;
}

.eyebrow {
  margin: 0 0 8px;
  color: var(--jt-accent);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.1em;
}

h1 {
  margin: 0;
  color: var(--jt-text-primary);
  font-size: clamp(1.45rem, 6vw, 1.9rem);
  font-weight: 750;
}

.description {
  margin: 8px 0 22px;
  color: var(--jt-text-secondary);
  font-size: 0.86rem;
  line-height: 1.5;
}

.account-form {
  display: flex;
  flex-direction: column;
  gap: 17px;
  padding: 20px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
}

.field {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--jt-text-secondary);
  font-size: 0.82rem;
}

.field b {
  color: var(--jt-loss);
}

.field input:not([type='radio']),
.field select {
  width: 100%;
  min-height: 46px;
  padding: 10px 12px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-md);
  background: var(--jt-surface-elevated);
  color: var(--jt-text-primary);
  color-scheme: dark;
}

.field input:focus,
.field select:focus {
  border-color: var(--jt-accent);
  outline: 2px solid var(--jt-accent-soft);
}

.account-type-field legend {
  margin-bottom: 9px;
}

.account-type-field label {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 38px;
  color: var(--jt-text-primary);
}

.account-type-field input {
  accent-color: var(--jt-accent);
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.form-message {
  margin: 0;
  color: var(--jt-loss);
  font-size: 0.82rem;
}

@media (max-width: 380px) {
  .field-grid {
    grid-template-columns: 1fr;
  }
}
</style>
