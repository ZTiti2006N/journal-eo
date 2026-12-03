<template>
  <AuthLayout>
    <form class="auth-form" @submit.prevent="handleReset">
      <h1>Réinitialiser le mot de passe</h1>
      <p>Un lien de réinitialisation sera envoyé à votre adresse email.</p>
      <ion-input v-model="email" type="email" label="Email" label-placement="stacked" autocomplete="email" required />
      <p v-if="message" :class="{ success }" class="form-message" role="status">
        {{ message }}
      </p>
      <ion-button expand="block" type="submit" :disabled="loading">
        <ion-spinner v-if="loading" name="crescent" />
        <span v-else>Envoyer le lien</span>
      </ion-button>
      <RouterLink :to="{ name: 'login' }">Retour à la connexion</RouterLink>
    </form>
  </AuthLayout>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonButton, IonInput, IonSpinner } from '@ionic/vue';
import { RouterLink } from 'vue-router';

import { getAuthErrorMessage, resetPassword } from '@/services/auth/authService';
import AuthLayout from '@/components/auth/AuthLayout.vue';

const email = ref('');
const message = ref('');
const success = ref(false);
const loading = ref(false);

async function handleReset() {
  message.value = '';
  success.value = false;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    message.value = 'Veuillez entrer une adresse email valide.';
    return;
  }

  loading.value = true;
  try {
    await resetPassword(email.value);
    success.value = true;
    message.value = 'Si un compte existe pour cette adresse, un lien de réinitialisation a été envoyé.';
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

.auth-form h1,
.auth-form > p {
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

.form-message.success {
  color: #d4ff5a;
}
</style>
