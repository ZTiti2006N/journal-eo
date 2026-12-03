import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';
import { computed } from 'vue';

import { navigationStatusKey } from '@/components/shared/navigationStatus';
import DashboardPage from '@/views/dashboard/DashboardPage.vue';

describe('DashboardPage.vue', () => {
  test('shows an honest empty state before any trades are recorded', () => {
    const wrapper = mount(DashboardPage, {
      global: {
        provide: {
          [navigationStatusKey]: {
            unreadCount: computed(() => 0),
            notificationCountError: computed(() => false),
          },
        },
        stubs: {
          IonButton: { template: '<button><slot /></button>' },
        },
      },
    });
    expect(wrapper.text()).toContain('Votre journal commence ici');
    expect(wrapper.text()).toContain('Ajouter un trade');
  });
});
