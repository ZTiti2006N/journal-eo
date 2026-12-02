<template>
  <ion-page>
    <!-- Fond dégradé sombre -->
    <ion-content :fullscreen="true" class="custom-background">
      <div class="login-wrapper">

        <!-- Logo / Titre -->
        <div class="header">
          <!-- Logo textuel stylisé -->
          <div class="logo-container">
            <span class="logo-text">Journal</span><span class="logo-accent">-Eo</span>
          </div>
        </div>

        <!-- Formulaire -->
        <div class="form-container">
          <!-- Sous-titre avec la couleur du bouton -->
          <p class="subtitle"> <span class="highlight">Connectez-vous</span> ou créez votre compte </p>
          <!-- Champ Email -->
          <div class="input-group" :class="{ 'has-error': emailError }">
            <ion-input
              type="email"
              v-model="email"
              placeholder="Email"
              class="custom-input"
            ></ion-input>
            <ion-icon :icon="arrowForwardOutline" class="input-icon"></ion-icon>
          </div>

          <!-- Message d'erreur -->
          <p v-if="emailError" class="error-text">{{ emailError }}</p>

          <!-- Bouton Commencer -->
          <ion-button expand="block" class="start-btn" @click="handleStart">
            Commencer
            <ion-icon slot="end" :icon="chevronForwardOutline"></ion-icon>
          </ion-button>

          <!-- Séparateur -->
          <div class="separator">
            <span>Ou continuer avec</span>
          </div>

          <!-- Bouton Google -->
          <ion-button expand="block" fill="outline" class="google-btn" @click="handleGoogleLogin">
            <ion-icon slot="start" :icon="logoGoogle" color="white"></ion-icon>
            Google
          </ion-button>
        </div>

      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import { IonIcon } from '@ionic/vue'; // Import du composant IonIcon
import { logoGoogle, arrowForwardOutline, chevronForwardOutline } from 'ionicons/icons';

const email = ref('');
const emailError = ref('');

const handleStart = () => {
  emailError.value = '';
  if (!email.value || email.value.trim() === '') {
    emailError.value = "Veuillez remplir l'email.";
    return;
  }
  if (!email.value.includes('@')) {
    emailError.value = "Veuillez entrer un email valide.";
    return;
  }
  console.log("Email valide :", email.value);
};

const handleGoogleLogin = () => {
  console.log("Tentative de connexion avec Google...");
};
</script>

<style scoped>
.custom-background {
  --background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
  color: white;
}

.login-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 20px;
}

/* En-tête et Logo */
.header {
  text-align: center;
  margin-top: 10vh;
}

/* --- Style du Logo Textuel --- */
.logo-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 10px;
}

.logo-text {
  font-size: 3.5rem;
  font-weight: 900;
  color: #ffffff;
  letter-spacing: -2px;
}

.logo-accent {
  font-size: 3.5rem;
  font-weight: 900;
  color: #d4ff5a; /* Le jaune/vert du bouton */
  letter-spacing: -2px;
}

/* --- Sous-titre --- */
.subtitle {
  color: #a0a0a0;
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 15px; /* Ajoute un peu d'espace avant le champ email */
  text-align: center;  /* Centre le texte */
}

.subtitle .highlight {
  color: #d4ff5a; /* Le jaune/vert vif */
  font-weight: 700; /* Un peu plus gras pour ressortir */
}

.form-container {
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
  margin-top: 5vh;
}

.input-group {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 30px;
  padding: 0 15px;
  margin-bottom: 5px;
  transition: border-color 0.3s;
}

.input-group.has-error {
  border-color: #eb445a;
}

.custom-input {
  --color: white;
  --placeholder-color: #888;
  --padding-start: 10px;
  --padding-end: 10px;
  flex: 1;
}

.input-icon {
  color: #888;
  font-size: 20px;
}

.error-text {
  color: #eb445a;
  font-size: 0.85rem;
  margin-left: 15px;
  margin-bottom: 15px;
}

.start-btn {
  --background: #d4ff5a;
  --color: #000000;
  --border-radius: 30px;
  height: 55px;
  font-weight: 700;
  font-size: 1.1rem;
  margin-top: 10px;
}

.separator {
  text-align: center;
  margin: 30px 0 20px 0;
  color: #888;
  font-size: 0.9rem;
}

.google-btn {
  --border-radius: 30px;
  --border-color: rgba(255, 255, 255, 0.2);
  --color: white;
  height: 50px;
  font-weight: 500;
}
</style>
