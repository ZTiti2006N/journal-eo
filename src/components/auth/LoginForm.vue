<template>
  <form class="form-container" novalidate @submit.prevent="handleLogin">
    <p class="subtitle"><span class="highlight">Connectez-vous</span> ou créez votre compte</p>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input v-model="email" type="email" autocomplete="email" placeholder="Email" class="custom-input" required />
      <ion-icon :icon="arrowForwardOutline" class="input-icon" />
    </div>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input
        v-model="password"
        type="password"
        autocomplete="current-password"
        placeholder="Mot de passe"
        class="custom-input"
        required
      />
    </div>

    <p v-if="displayedError" class="error-text" role="alert">
      {{ displayedError }}
    </p>
    <p v-if="successMessage" class="success-text" role="status">
      {{ successMessage }}
    </p>
    <p v-if="!firebaseConfigured" class="configuration-message" role="status">
      Firebase n’est pas encore configuré. Consultez FIREBASE_SETUP.md. Variables manquantes :
      {{ missingFirebaseEnv.join(', ') }}.
    </p>

    <ion-button expand="block" class="start-btn" type="submit" :disabled="loading || !firebaseConfigured">
      <ion-spinner v-if="loading" name="crescent" />
      <template v-else>
        Se connecter
        <ion-icon slot="end" :icon="chevronForwardOutline" />
      </template>
    </ion-button>

    <div class="separator">
      <span>Ou continuer avec</span>
    </div>

    <ion-button
      expand="block"
      fill="outline"
      class="google-btn"
      type="button"
      :disabled="loading || !firebaseConfigured"
      @click="handleGoogleLogin"
    >
      <ion-icon slot="start" :icon="logoGoogle" />
      Google
    </ion-button>

    <nav class="auth-links" aria-label="Options de connexion">
      <RouterLink :to="{ name: 'forgot-password' }">Mot de passe oublié ?</RouterLink>
      <RouterLink :to="{ name: 'register' }">Créer un compte</RouterLink>
    </nav>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonButton, IonIcon, IonInput, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { arrowForwardOutline, chevronForwardOutline, logoGoogle } from 'ionicons/icons';
import { RouterLink } from 'vue-router';

import { useAuth } from '@/composables/auth/useAuth';
import { firebaseConfigured, missingFirebaseEnv } from '@/infrastructure/firebase/firebaseConfig';
import { getAuthErrorMessage } from '@/services/auth/authService';

const emit = defineEmits<{
  authenticated: [];
}>();

const email = ref('');
const password = ref('');
const formError = ref('');
const successMessage = ref('');
const { loading, errorMessage: authError, clearError, login, loginGoogle } = useAuth();

const displayedError = computed(() => formError.value || authError.value);

onIonViewWillEnter(() => {
  formError.value = '';
  successMessage.value = '';
  clearError();
});

async function handleLogin() {
  formError.value = '';
  successMessage.value = '';
  clearError();

  if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    formError.value = 'Veuillez entrer une adresse email valide.';
    return;
  }
  if (!password.value) {
    formError.value = 'Veuillez entrer votre mot de passe.';
    return;
  }

  try {
    await login({ email: email.value, password: password.value });
    successMessage.value = 'Connexion réussie. Redirection en cours...';
    emit('authenticated');
  } catch (error) {
    formError.value = getAuthErrorMessage(error);
  }
}

async function handleGoogleLogin() {
  formError.value = '';
  successMessage.value = '';
  clearError();

  try {
    await loginGoogle();
    successMessage.value = 'Connexion réussie. Redirection en cours...';
    emit('authenticated');
  } catch (error) {
    formError.value = getAuthErrorMessage(error);
  }
}
</script>

<style scoped>
.subtitle {
  color: var(--jt-text-secondary);
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 15px;
  text-align: center;
}

.subtitle .highlight {
  color: var(--jt-accent);
  font-weight: 700;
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
  background: var(--jt-surface);
  border: 1px solid var(--jt-border);
  border-radius: 30px;
  padding: 0 15px;
  margin-bottom: 10px;
  transition: border-color 0.3s;
}

.input-group.has-error {
  border-color: #eb445a;
}

.custom-input {
  --color: var(--jt-text-primary);
  --placeholder-color: var(--jt-text-muted);
  --padding-start: 10px;
  --padding-end: 10px;
  flex: 1;
}

.input-icon {
  color: var(--jt-text-muted);
  font-size: 20px;
}

.error-text {
  color: #eb445a;
  font-size: 0.85rem;
  margin-left: 15px;
  margin-bottom: 15px;
}

.success-text {
  color: var(--jt-profit);
  font-size: 0.85rem;
  margin-left: 15px;
  margin-bottom: 15px;
}

.start-btn {
  --background: var(--jt-accent);
  --color: var(--ion-color-primary-contrast);
  --border-radius: 30px;
  height: 55px;
  font-weight: 700;
  font-size: 1.1rem;
  margin-top: 10px;
}

.configuration-message {
  color: #ffd166;
  font-size: 0.85rem;
  line-height: 1.4;
  margin: 12px 4px;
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

.auth-links {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  font-size: 0.9rem;
}

.auth-links a {
  color: var(--jt-accent);
}
</style>
