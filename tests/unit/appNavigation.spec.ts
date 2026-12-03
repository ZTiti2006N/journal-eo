import { mount } from '@vue/test-utils';
import { describe, expect, test, vi } from 'vitest';
import { computed } from 'vue';

import AppBottomNavigation from '@/components/shared/AppBottomNavigation.vue';
import AppHeader from '@/components/shared/AppHeader.vue';
import { navigationStatusKey } from '@/components/shared/navigationStatus';

const routeState = vi.hoisted(() => ({ params: {} as Record<string, string> }));

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
}));

const ionicStubs = {
  IonBadge: { template: '<span><slot /></span>' },
  IonButton: {
    inheritAttrs: false,
    template: '<button v-bind="$attrs"><slot /></button>',
  },
  IonButtons: { template: '<div><slot /></div>' },
  IonHeader: { template: '<header><slot /></header>' },
  IonIcon: { template: '<span />' },
  IonLabel: { template: '<span><slot /></span>' },
  IonTabBar: { template: '<nav><slot /></nav>' },
  IonTabButton: {
    props: ['href', 'tab'],
    template: '<a :href="href" :data-tab="tab"><slot /></a>',
  },
  IonTitle: { template: '<h1><slot /></h1>' },
  IonToolbar: { template: '<div><slot /></div>' },
};

describe('shared app navigation', () => {
  test('shows account navigation only after a trading account is selected', () => {
    routeState.params = {};
    const wrapper = mount(AppBottomNavigation, { global: { stubs: ionicStubs } });

    expect(wrapper.findAll('nav a').map((link) => link.attributes('href'))).toEqual(['/dashboard', '/profile']);

    routeState.params = { accountId: 'account-1' };
    const accountWrapper = mount(AppBottomNavigation, { global: { stubs: ionicStubs } });
    expect(accountWrapper.findAll('nav a').map((link) => link.attributes('href'))).toEqual([
      '/accounts/account-1/dashboard',
      '/accounts/account-1/trades',
      '/accounts/account-1/calendar',
      '/accounts/account-1/statistics',
      '/profile',
    ]);
  });

  test('keeps the notification center reachable from the shared header', () => {
    const wrapper = mount(AppHeader, {
      props: { title: 'Dashboard' },
      global: {
        provide: {
          [navigationStatusKey]: {
            unreadCount: computed(() => 3),
            notificationCountError: computed(() => false),
          },
        },
        stubs: ionicStubs,
      },
    });

    expect(wrapper.find('h1').text()).toBe('Dashboard');
    expect(wrapper.find('.notification-action').attributes('aria-label')).toContain('3 non lue(s)');
    expect(wrapper.find('.notification-count').text()).toBe('3');
  });
});
