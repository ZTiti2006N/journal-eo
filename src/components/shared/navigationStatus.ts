import type { ComputedRef, InjectionKey } from 'vue';

export interface NavigationStatus {
  unreadCount: ComputedRef<number>;
  notificationCountError: ComputedRef<boolean>;
}

export const navigationStatusKey: InjectionKey<NavigationStatus> = Symbol('navigation-status');
