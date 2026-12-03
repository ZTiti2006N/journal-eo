import type { User } from 'firebase/auth';
import { ref, shallowRef } from 'vue';
import type { Ref, ShallowRef } from 'vue';

import { getAuthErrorMessage, observeAuthState } from '@/services/auth/authService';

interface AuthState {
  user: ShallowRef<User | null>;
  ready: Ref<boolean>;
  errorMessage: Ref<string>;
  setUser: (user: User | null) => void;
  waitUntilReady: () => Promise<User | null>;
}

const user = shallowRef<User | null>(null);
const ready = ref(false);
const errorMessage = ref('');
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
    errorMessage,
    setUser: (currentUser: User | null) => {
      user.value = currentUser;
      ready.value = true;
      errorMessage.value = '';
    },
    waitUntilReady: async () => {
      await initializeAuthState();
      return user.value;
    },
  };
}
