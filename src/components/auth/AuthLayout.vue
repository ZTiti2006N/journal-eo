<template>
  <ion-page>
    <ion-content :fullscreen="true" class="custom-background">
      <div class="auth-wrapper">
        <AuthHeader />
        <slot />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';

import AuthHeader from '@/components/auth/AuthHeader.vue';
</script>

<style scoped>
.custom-background {
  --background: var(--jt-background);
  color: var(--jt-text-primary);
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
