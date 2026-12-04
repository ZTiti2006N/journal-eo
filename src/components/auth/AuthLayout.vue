<template>
  <ion-page>
    <ion-content :fullscreen="true" class="custom-background" :class="{ 'login-background': loginTheme }">
      <div class="auth-wrapper">
        <AuthHeader :is-journal-eo="loginTheme" />
        <slot />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';

import AuthHeader from '@/components/auth/AuthHeader.vue';

withDefaults(defineProps<{ loginTheme?: boolean }>(), {
  loginTheme: false,
});
</script>

<style scoped>
.custom-background {
  --background: linear-gradient(160deg, var(--jt-background), var(--jt-surface) 52%, var(--jt-background));
  color: var(--jt-text-primary);
}

.login-background {
  --background: linear-gradient(160deg, var(--jt-background), var(--jt-surface) 52%, var(--jt-background));
}

.auth-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  width: min(100%, 480px);
  min-height: 100%;
  margin: 0 auto;
  padding: 24px 20px;
}
</style>
