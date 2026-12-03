<template>
  <AuthLayout>
    <RegisterForm @registered="handleRegistered" />
  </AuthLayout>
</template>

<script setup lang="ts">
import { useIonRouter } from '@ionic/vue';

import AuthLayout from '@/components/auth/AuthLayout.vue';
import RegisterForm from '@/components/auth/RegisterForm.vue';

const ionRouter = useIonRouter();

async function handleRegistered() {
  ionRouter.navigate('/dashboard', 'root', 'replace');
}
</script>
