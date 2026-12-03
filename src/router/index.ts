import { createRouter, createWebHistory } from '@ionic/vue-router';

import { authenticationGuard } from './guards';
import { routes } from './routes';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(authenticationGuard);

export default router;

