<template>
  <AuthLayout>
    <form class="auth-form" @submit.prevent="handleRegister">
      <h1>Créer un compte</h1>
      <ion-input v-model="displayName" label="Nom affiché" label-placement="stacked" autocomplete="name" required />
      <ion-input v-model="email" type="email" label="Email" label-placement="stacked" autocomplete="email" required />
      <ion-input
        v-model="password"
        type="password"
        label="Mot de passe"
        label-placement="stacked"
        autocomplete="new-password"
        required
      />
      <ion-input
        v-model="passwordConfirmation"
        type="password"
        label="Confirmer le mot de passe"
        label-placement="stacked"
        autocomplete="new-password"
        required
      />
      <p v-if="message" class="form-message" role="alert">{{ message }}</p>
      <p v-if="!firebaseConfigured" class="form-message configuration-message" role="status">
        Firebase n’est pas encore configuré. Consultez FIREBASE_SETUP.md.
      </p>
      <ion-button expand="block" type="submit" :disabled="loading || !firebaseConfigured">
        <ion-spinner v-if="loading" name="crescent" />
        <span v-else>Créer mon compte</span>
      </ion-button>
      <RouterLink :to="{ name: 'login' }">Déjà inscrit ? Se connecter</RouterLink>
    </form>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonButton, IonInput, IonSpinner } from '@ionic/vue';
import { RouterLink, useRouter } from 'vue-router';

import { registerWithEmail, getAuthErrorMessage } from '@/services/auth/authService';
import { firebaseConfigured } from '@/infrastructure/firebase/firebaseConfig';
import { useAuth } from '@/composables/useAuth';
import AuthLayout from '@/components/auth/AuthLayout.vue';

const displayName = ref('');
const email = ref('');
const password = ref('');
const passwordConfirmation = ref('');
const message = ref('');
const loading = ref(false);
const router = useRouter();
const { setUser } = useAuth();

async function handleRegister() {
  message.value = '';
  if (displayName.value.trim().length < 2) {
    message.value = 'Le nom affiché doit contenir au moins 2 caractères.';
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    message.value = 'Veuillez entrer une adresse email valide.';
    return;
  }
  if (password.value.length < 6) {
    message.value = 'Choisissez un mot de passe d’au moins 6 caractères.';
    return;
  }
  if (password.value !== passwordConfirmation.value) {
    message.value = 'Les deux mots de passe ne correspondent pas.';
    return;
  }

  loading.value = true;
  try {
    const user = await registerWithEmail({
      displayName: displayName.value,
      email: email.value,
      password: password.value,
    });
    setUser(user);
    await router.replace({ name: 'dashboard' });
  } catch (error) {
    message.value = getAuthErrorMessage(error);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-form {
  display: grid;
  gap: 16px;
  width: min(100%, 400px);
  margin: 5vh auto 0;
  color: white;
}

.auth-form h1 {
  text-align: center;
}

.auth-form ion-input {
  --background: rgba(255, 255, 255, 0.1);
  --color: white;
  --border-radius: 12px;
  --padding-start: 14px;
}

.auth-form a {
  color: #d4ff5a;
  text-align: center;
}

.form-message {
  color: #ff7b88;
  margin: 0;
}

.configuration-message {
  color: #ffd166;
}
</style>
