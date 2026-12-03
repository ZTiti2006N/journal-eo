import type { User } from 'firebase/auth';
import { computed, ref, shallowRef } from 'vue';
import type { ComputedRef, Ref, ShallowRef } from 'vue';

import {
  getAuthErrorMessage,
  loginWithEmail,
  loginWithGoogle,
  logout,
  observeAuthState,
  registerWithEmail,
  resetPassword,
} from '@/services/auth/authService';
import type { LoginInput, RegisterInput } from '@/types/auth/auth.types';

export interface AuthState {
  user: ShallowRef<User | null>;
  ready: Ref<boolean>;
  loading: Ref<boolean>;
  errorMessage: Ref<string>;
  isAuthenticated: ComputedRef<boolean>;
  setUser: (user: User | null) => void;
  clearError: () => void;
  waitUntilReady: () => Promise<User | null>;
  login: (input: LoginInput) => Promise<User>;
  loginGoogle: () => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  sendPasswordReset: (email: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const user = shallowRef<User | null>(null);
const ready = ref(false);
const loading = ref(false);
const errorMessage = ref('');
const isAuthenticated = computed(() => user.value !== null);
let initialState: Promise<void> | undefined;

function initializeAuthState(): Promise<void> {
  if (initialState) {
    return initialState;
  }

  initialState = new Promise((resolve) => {
    let firstEvent = true;

    observeAuthState(
      (currentUser) => {
        user.value = currentUser;
        ready.value = true;

        if (firstEvent) {
          firstEvent = false;
          resolve();
        }
      },
      (error) => {
        errorMessage.value = getAuthErrorMessage(error);
        ready.value = true;

        if (firstEvent) {
          firstEvent = false;
          resolve();
        }
      },
    );
  });

  return initialState;
}

export function useAuth(): AuthState {
  return {
    user,
    ready,
    loading,
    errorMessage,
    isAuthenticated,
    setUser: (currentUser: User | null) => {
      user.value = currentUser;
      ready.value = true;
      errorMessage.value = '';
    },
    clearError: () => {
      errorMessage.value = '';
    },
    waitUntilReady: async () => {
      await initializeAuthState();
      return user.value;
    },
    login: async (input: LoginInput) => {
      loading.value = true;
      errorMessage.value = '';
      try {
        const authenticatedUser = await loginWithEmail(input.email, input.password);
        user.value = authenticatedUser;
        ready.value = true;
        return authenticatedUser;
      } catch (error) {
        console.error(
          'Google login error:',
          error instanceof Error ? `${error.name}: ${error.message}` : JSON.stringify(error),
        );
        errorMessage.value = getAuthErrorMessage(error);
        throw error;
      } finally {
        loading.value = false;
      }
    },
    loginGoogle: async () => {
      loading.value = true;
      errorMessage.value = '';
      try {
        const authenticatedUser = await loginWithGoogle();
        user.value = authenticatedUser;
        ready.value = true;
        return authenticatedUser;
      } catch (error) {
        console.error(
          'Google login error:',
          error instanceof Error ? `${error.name}: ${error.message}` : JSON.stringify(error),
        );
        errorMessage.value = getAuthErrorMessage(error);
        throw error;
      } finally {
        loading.value = false;
      }
    },
    register: async (input: RegisterInput) => {
      loading.value = true;
      errorMessage.value = '';
      try {
        const createdUser = await registerWithEmail(input);
        user.value = createdUser;
        ready.value = true;
        return createdUser;
      } catch (error) {
        console.error(
          'Google login error:',
          error instanceof Error ? `${error.name}: ${error.message}` : JSON.stringify(error),
        );
        errorMessage.value = getAuthErrorMessage(error);
        throw error;
      } finally {
        loading.value = false;
      }
    },
    sendPasswordReset: async (email: string) => {
      loading.value = true;
      errorMessage.value = '';
      try {
        await resetPassword(email);
      } catch (error) {
        console.error(
          'Google login error:',
          error instanceof Error ? `${error.name}: ${error.message}` : JSON.stringify(error),
        );
        errorMessage.value = getAuthErrorMessage(error);
        throw error;
      } finally {
        loading.value = false;
      }
    },
    signOutUser: async () => {
      loading.value = true;
      errorMessage.value = '';
      try {
        await logout();
        user.value = null;
        ready.value = true;
      } catch (error) {
        console.error(
          'Google login error:',
          error instanceof Error ? `${error.name}: ${error.message}` : JSON.stringify(error),
        );
        errorMessage.value = getAuthErrorMessage(error);
        throw error;
      } finally {
        loading.value = false;
      }
    },
  };
}
