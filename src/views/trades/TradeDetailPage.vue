<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Détail de la transaction</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <FeaturePlaceholder title="Détail de la transaction" />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';

import FeaturePlaceholder from '@/components/shared/FeaturePlaceholder.vue';
</script>
