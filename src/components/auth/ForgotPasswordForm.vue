<template>
  <form class="form-container" novalidate @submit.prevent="handleReset">
    <p class="subtitle"><span class="highlight">Mot de passe oublié</span></p>
    <p class="helper-text">Un lien de réinitialisation sera envoyé à votre adresse email.</p>

    <div class="input-group" :class="{ 'has-error': Boolean(displayedError) }">
      <ion-input v-model="email" type="email" autocomplete="email" placeholder="Email" class="custom-input" required />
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
        Envoyer le lien
        <ion-icon slot="end" :icon="chevronForwardOutline" />
      </template>
    </ion-button>

    <nav class="auth-links" aria-label="Navigation récupération">
      <RouterLink :to="{ name: 'login' }">Retour à la connexion</RouterLink>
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

const email = ref('');
const formError = ref('');
const successMessage = ref('');
const { loading, errorMessage: authError, clearError, sendPasswordReset } = useAuth();

const displayedError = computed(() => formError.value || authError.value);

async function handleReset() {
  formError.value = '';
  successMessage.value = '';
  clearError();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    formError.value = 'Veuillez entrer une adresse email valide.';
    return;
  }

  try {
    await sendPasswordReset(email.value);
    successMessage.value = 'Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé.';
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
  margin-bottom: 8px;
  text-align: center;
}

.subtitle .highlight {
  color: var(--jt-accent);
  font-weight: 700;
}

.helper-text {
  color: var(--jt-text-secondary);
  font-size: 0.9rem;
  text-align: center;
  margin-bottom: 20px;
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
