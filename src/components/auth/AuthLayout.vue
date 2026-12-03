<template>
  <ion-page>
    <ion-content :fullscreen="true" class="custom-background">
      <div class="auth-wrapper">
        <header class="brand-header">
          <div class="logo-container">
            <span class="logo-text">Journal</span><span class="logo-accent"> Trading</span>
          </div>
        </header>
        <slot />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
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

.brand-header {
  margin-top: 10vh;
  text-align: center;
}

.logo-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 10px;
}

.logo-text,
.logo-accent {
  font-size: 3.5rem;
  font-weight: 900;
  letter-spacing: -2px;
}

.logo-text {
  color: #ffffff;
}

.logo-accent {
  color: #d4ff5a;
}

@media (max-width: 380px) {
  .logo-text,
  .logo-accent {
    font-size: 2.8rem;
  }
}
</style>
