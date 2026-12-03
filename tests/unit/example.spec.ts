import { mount } from '@vue/test-utils';
import { describe, expect, test } from 'vitest';

import DashboardPage from '@/views/dashboard/DashboardPage.vue';

describe('DashboardPage.vue', () => {
  test('shows an honest empty state before any trades are recorded', () => {
    const wrapper = mount(DashboardPage);
    expect(wrapper.text()).toContain('Aucune donnée pour le moment');
    expect(wrapper.text()).toContain('Ajouter une transaction');
  });
});
