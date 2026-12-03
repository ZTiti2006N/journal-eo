import type { NavigationGuard } from 'vue-router';

import { useAuth } from '@/composables/auth/useAuth';

export const authenticationGuard: NavigationGuard = async (to) => {
  const isPrivate = to.matched.some((record) => record.meta.requiresAuth);
  const isGuestOnly = to.matched.some((record) => record.meta.requiresGuest);

  if (!isPrivate && !isGuestOnly) {
    return true;
  }

  const { waitUntilReady } = useAuth();
  const user = await waitUntilReady();

  if (isPrivate && !user) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (isGuestOnly && user) {
    return { name: 'dashboard' };
  }

  return true;
};
