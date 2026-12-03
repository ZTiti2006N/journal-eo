<template>
  <AuthLayout>
    <form class="form-container" @submit.prevent="handleLogin">
      <p class="subtitle"><span class="highlight">Connectez-vous</span> ou créez votre compte</p>

      <div class="input-group" :class="{ 'has-error': formError }">
        <ion-input
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="Email"
          class="custom-input"
          required
        />
        <ion-icon :icon="arrowForwardOutline" class="input-icon" />
      </div>

      <div class="input-group" :class="{ 'has-error': formError }">
        <ion-input
          v-model="password"
          type="password"
          autocomplete="current-password"
          placeholder="Mot de passe"
          class="custom-input"
          required
        />
      </div>

      <p v-if="formError || authError" class="error-text" role="alert">
        {{ formError || authError }}
      </p>
      <p v-if="!firebaseConfigured" class="configuration-message" role="status">
        Firebase n’est pas encore configuré. Consultez FIREBASE_SETUP.md. Variables manquantes :
        {{ missingFirebaseEnv.join(', ') }}.
      </p>

      <ion-button expand="block" class="start-btn" type="submit" :disabled="loading">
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
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonButton, IonIcon, IonInput, IonSpinner } from '@ionic/vue';
import { logoGoogle, arrowForwardOutline, chevronForwardOutline } from 'ionicons/icons';
import { RouterLink, useRoute, useRouter } from 'vue-router';

import AuthLayout from '@/components/auth/AuthLayout.vue';
import { firebaseConfigured, missingFirebaseEnv } from '@/infrastructure/firebase/firebaseConfig';
import { getAuthErrorMessage, loginWithEmail, loginWithGoogle } from '@/services/auth/authService';
import { useAuth } from '@/composables/useAuth';

const email = ref('');
const password = ref('');
const formError = ref('');
const loading = ref(false);
const route = useRoute();
const router = useRouter();
const { errorMessage: authError, setUser } = useAuth();

async function handleLogin() {
  formError.value = '';

  if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    formError.value = 'Veuillez entrer une adresse email valide.';
    return;
  }
  if (!password.value) {
    formError.value = 'Veuillez entrer votre mot de passe.';
    return;
  }

  loading.value = true;
  try {
    const user = await loginWithEmail(email.value, password.value);
    setUser(user);
    const redirect = route.query.redirect;
    const destination =
      typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/dashboard';
    await router.replace(destination);
  } catch (error) {
    formError.value = getAuthErrorMessage(error);
  } finally {
    loading.value = false;
  }
}

async function handleGoogleLogin() {
  formError.value = '';
  loading.value = true;
  try {
    const user = await loginWithGoogle();
    setUser(user);
    await router.replace({ name: 'dashboard' });
  } catch (error) {
    formError.value = getAuthErrorMessage(error);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.subtitle {
  color: #a0a0a0;
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 15px;
  text-align: center;
}

.subtitle .highlight {
  color: #d4ff5a;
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
  color: #d4ff5a;
}
</style>
