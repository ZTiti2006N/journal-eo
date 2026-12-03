import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import { computed } from 'vue';

import { navigationStatusKey } from '@/components/shared/navigationStatus';
import SubAccountsPage from '@/views/accounts/SubAccountsPage.vue';

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/composables/auth/useAuth', () => ({
  useAuth: () => ({ user: { value: { uid: 'user-1' } } }),
}));

vi.mock('@/services/tradingAccountService', () => ({
  listTradingAccounts: vi.fn().mockResolvedValue([]),
}));

describe('SubAccountsPage.vue', () => {
  test('shows the create-account empty state when no accounts exist', () => {
    const wrapper = mount(SubAccountsPage, {
      global: {
        provide: {
          [navigationStatusKey]: {
            unreadCount: computed(() => 0),
            notificationCountError: computed(() => false),
          },
        },
        stubs: {
          IonButton: { template: '<button><slot /></button>' },
          IonFabButton: { template: '<button><slot /></button>' },
          IonIcon: { template: '<span />' },
          IonPage: { template: '<main><slot /></main>' },
          IonContent: { template: '<section><slot /></section>' },
          IonFab: { template: '<div><slot /></div>' },
          IonSpinner: { template: '<span />' },
          AppHeader: { template: '<header />' },
        },
      },
    });
    expect(wrapper.text()).toContain('Vous n’avez pas encore de compte.');
    expect(wrapper.text()).toContain('Créer mon premier compte');
  });
});
