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
  --background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
  color: white;
}

.auth-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 100%;
  padding: 20px;
}
</style>
