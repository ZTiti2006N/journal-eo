<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Tableau de bord</ion-title>
        <ion-buttons slot="end">
          <ion-button :disabled="loading" @click="handleLogout">Déconnexion</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <section class="welcome">
        <p class="eyebrow">JOURNAL TRADING</p>
        <h1>Votre espace de suivi</h1>
        <p>Enregistrez vos transactions pour commencer à suivre vos performances.</p>
      </section>
      <ion-card>
        <ion-card-header>
          <ion-card-title>Aucune donnée pour le moment</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          Le capital, les résultats et les graphiques apparaîtront après l’ajout de vos premiers trades.
        </ion-card-content>
      </ion-card>
      <ion-button router-link="/trades/new" expand="block">Ajouter une transaction</ion-button>
      <p v-if="errorMessage" class="error-message" role="alert">{{ errorMessage }}</p>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { useRouter } from 'vue-router';

import { useAuth } from '@/composables/useAuth';
import { getAuthErrorMessage, logout } from '@/services/auth/authService';

const router = useRouter();
const loading = ref(false);
const errorMessage = ref('');
const { setUser } = useAuth();

async function handleLogout() {
  loading.value = true;
  errorMessage.value = '';
  try {
    await logout();
    setUser(null);
    await router.replace({ name: 'login' });
  } catch (error) {
    errorMessage.value = getAuthErrorMessage(error);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.welcome {
  margin: 1.5rem 0 2rem;
}

.eyebrow {
  color: var(--ion-color-primary);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.welcome h1 {
  margin: 0.4rem 0;
}

.welcome > p:last-child,
.error-message {
  color: var(--ion-color-medium);
}

.error-message {
  color: var(--ion-color-danger);
}
</style>
