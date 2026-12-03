<template>
  <ion-tab-bar class="app-bottom-nav" slot="bottom" aria-label="Navigation principale">
    <ion-tab-button v-if="accountId" class="app-tab" tab="dashboard" :href="accountPath('dashboard')">
      <ion-icon :icon="gridOutline" aria-hidden="true" />
      <ion-label>Dashboard</ion-label>
    </ion-tab-button>
    <ion-tab-button v-if="accountId" class="app-tab" tab="trades" :href="accountPath('trades')">
      <ion-icon :icon="swapHorizontalOutline" aria-hidden="true" />
      <ion-label>Trades</ion-label>
    </ion-tab-button>
    <ion-tab-button v-if="accountId" class="app-tab" tab="calendar" :href="accountPath('calendar')">
      <ion-icon :icon="calendarOutline" aria-hidden="true" />
      <ion-label>Calendrier</ion-label>
    </ion-tab-button>
    <ion-tab-button v-if="accountId" class="app-tab" tab="statistics" :href="accountPath('statistics')">
      <ion-icon :icon="statsChartOutline" aria-hidden="true" />
      <ion-label>Stats</ion-label>
    </ion-tab-button>
    <ion-tab-button v-if="!accountId" class="app-tab" tab="accounts" href="/dashboard">
      <ion-icon :icon="gridOutline" aria-hidden="true" />
      <ion-label>Comptes</ion-label>
    </ion-tab-button>
    <ion-tab-button class="app-tab" tab="profile" href="/profile">
      <ion-icon :icon="personOutline" aria-hidden="true" />
      <ion-label>Profil</ion-label>
    </ion-tab-button>
  </ion-tab-bar>
</template>

<script setup lang="ts">
import { IonIcon, IonLabel, IonTabBar, IonTabButton } from '@ionic/vue';
import { calendarOutline, gridOutline, personOutline, statsChartOutline, swapHorizontalOutline } from 'ionicons/icons';
import { computed } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const accountId = computed(() => (typeof route.params.accountId === 'string' ? route.params.accountId : ''));

function accountPath(page: string): string {
  return `/accounts/${encodeURIComponent(accountId.value)}/${page}`;
}
</script>
