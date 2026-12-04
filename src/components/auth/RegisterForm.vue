<template>
  <form class="form-container" novalidate @submit.prevent="handleRegister">
    <p class="subtitle"><span class="highlight">Créez votre compte</span> Journal Trading</p>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input
        v-model="displayName"
        type="text"
        autocomplete="name"
        placeholder="Nom affiché"
        class="custom-input"
        required
      />
    </div>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input v-model="email" type="email" autocomplete="email" placeholder="Email" class="custom-input" required />
    </div>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input
        v-model="password"
        type="password"
        autocomplete="new-password"
        placeholder="Mot de passe"
        class="custom-input"
        required
      />
    </div>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input
        v-model="passwordConfirmation"
        type="password"
        autocomplete="new-password"
        placeholder="Confirmer le mot de passe"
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
        Créer mon compte
        <ion-icon slot="end" :icon="chevronForwardOutline" />
      </template>
    </ion-button>

    <nav class="auth-links" aria-label="Navigation inscription">
      <RouterLink :to="{ name: 'login' }">Déjà inscrit ? Se connecter</RouterLink>
    </nav>
  </form>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonButton, IonIcon, IonInput, IonSpinner } from '@ionic/vue';
import { chevronForwardOutline } from 'ionicons/icons';
import { RouterLink } from 'vue-router';

import { useAuth } from '@/composables/auth/useAuth';
import { firebaseConfigured, missingFirebaseEnv } from '@/infrastructure/firebase/firebaseConfig';
import { getAuthErrorMessage } from '@/services/auth/authService';

const emit = defineEmits<{
  registered: [];
}>();

const displayName = ref('');
const email = ref('');
const password = ref('');
const passwordConfirmation = ref('');
const formError = ref('');
const successMessage = ref('');
const { loading, errorMessage: authError, clearError, register } = useAuth();

const displayedError = computed(() => formError.value || authError.value);

async function handleRegister() {
  formError.value = '';
  successMessage.value = '';
  clearError();

  if (displayName.value.trim().length < 2) {
    formError.value = 'Le nom affiché doit contenir au moins 2 caractères.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    formError.value = 'Veuillez entrer une adresse email valide.';
    return;
  }
  if (password.value.length < 6) {
    formError.value = 'Choisissez un mot de passe d’au moins 6 caractères.';
    return;
  }
  if (password.value !== passwordConfirmation.value) {
    formError.value = 'Les deux mots de passe ne correspondent pas.';
    return;
  }

  try {
    await register({
      displayName: displayName.value,
      email: email.value,
      password: password.value,
    });
    successMessage.value = 'Compte créé avec succès. Redirection en cours...';
    emit('registered');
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
  margin-top: 4vh;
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

.configuration-message {
  color: #ffd166;
  font-size: 0.85rem;
  line-height: 1.4;
  margin: 12px 4px;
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

.auth-links {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  font-size: 0.9rem;
}

.auth-links a {
  color: var(--jt-accent);
}
</style>
