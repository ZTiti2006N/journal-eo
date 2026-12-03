<template>
  <ion-page>
    <ion-header>
      <ion-toolbar color="primary">
        <ion-title>Journal-Eo</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="handleLogout" color="light">
            <ion-icon slot="icon-only" :icon="logOutOutline"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="welcome-container">
        <h1>Bienvenue !</h1>
        <p v-if="userEmail">Vous êtes connecté en tant que :</p>
        <h2>{{ userEmail }}</h2>

        <p class="placeholder-text">
          C'est ici que s'affichera votre journal de trading très bientôt.
        </p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonIcon, IonButtons } from '@ionic/vue';
import { logOutOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';
import { auth } from '@/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const router = useRouter();
const userEmail = ref('');

// On vérifie qui est connecté au chargement de la page
onMounted(() => {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      userEmail.value = user.email || 'Email inconnu';
    } else {
      // Si pas d'utilisateur, on renvoie au login
      router.push('/login');
    }
  });
});

// Fonction de déconnexion
const handleLogout = async () => {
  try {
    await signOut(auth);
    router.push('/login');
  } catch (error) {
    console.error("Erreur lors de la déconnexion :", error);
  }
};
</script>

<style scoped>
.welcome-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

h1 {
  font-size: 2.5rem;
  font-weight: bold;
  color: var(--ion-color-primary);
}

h2 {
  font-size: 1.2rem;
  color: var(--ion-color-dark);
  background: #cc5555;
  padding: 10px 20px;
  border-radius: 20px;
  margin-top: 10px;
}

.placeholder-text {
  margin-top: 40px;
  color: var(--ion-color-medium);
  font-size: 1rem;
  font-style: italic;
}
</style>
