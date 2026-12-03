<template>
  <AuthLayout login-theme>
    <LoginForm @authenticated="handleAuthenticated" />
  </AuthLayout>
</template>

<script setup lang="ts">
import { useIonRouter } from '@ionic/vue';
import { useRoute } from 'vue-router';

import AuthLayout from '@/components/auth/AuthLayout.vue';
import LoginForm from '@/components/auth/LoginForm.vue';

const route = useRoute();
const ionRouter = useIonRouter();

async function handleAuthenticated() {
  const redirect = route.query.redirect;
  const destination =
    typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') && redirect !== '/'
      ? redirect
      : '/dashboard';
  ionRouter.navigate(destination, 'root', 'replace');
}
</script>
