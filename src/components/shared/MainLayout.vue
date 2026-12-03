<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="dashboard" href="/dashboard">
          <ion-icon :icon="gridOutline" />
          <ion-label>Accueil</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="trades" href="/trades">
          <ion-icon :icon="swapHorizontalOutline" />
          <ion-label>Trades</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="statistics" href="/statistics">
          <ion-icon :icon="statsChartOutline" />
          <ion-label>Stats</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="profile" href="/profile">
          <ion-icon :icon="personOutline" />
          <ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import { IonIcon, IonLabel, IonPage, IonRouterOutlet, IonTabBar, IonTabButton, IonTabs } from '@ionic/vue';
import { gridOutline, personOutline, statsChartOutline, swapHorizontalOutline } from 'ionicons/icons';
</script>
