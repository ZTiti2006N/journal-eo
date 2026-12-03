import { mount } from '@vue/test-utils';
import { FirebaseError } from 'firebase/app';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { RouteLocationNormalized } from 'vue-router';

import ForgotPasswordForm from '@/components/auth/ForgotPasswordForm.vue';
import LoginForm from '@/components/auth/LoginForm.vue';
import RegisterForm from '@/components/auth/RegisterForm.vue';
import { useAuth } from '@/composables/auth/useAuth';
import { authenticationGuard } from '@/router/guards';
import {
  getAuthErrorMessage,
  loginWithEmail,
  loginWithGoogle,
  logout,
  registerWithEmail,
  resetPassword,
} from '@/services/auth/authService';

const mockSignInWithEmailAndPassword = vi.fn();
const mockSignInWithPopup = vi.fn();
const mockGetAdditionalUserInfo = vi.fn();
const mockCreateUserWithEmailAndPassword = vi.fn();
const mockUpdateProfile = vi.fn();
const mockSignOut = vi.fn();
const mockSendPasswordResetEmail = vi.fn();
const mockSetPersistence = vi.fn();
const mockOnAuthStateChanged = vi.fn();
const mockCurrentUser = vi.hoisted(() => ({ value: null as { uid: string } | null }));
const mockSetDoc = vi.fn();
const mockGetDoc = vi.fn();
const mockDoc = vi.fn((_db, collection: string, id: string) => ({ path: `${collection}/${id}` }));
const mockServerTimestamp = vi.fn(() => 'SERVER_TIMESTAMP');
const mockIsNativePlatform = vi.fn(() => false);
const mockGetPlatform = vi.fn(() => 'web');
const mockDeletePushDeviceToken = vi.fn();
const mockStopPushNotificationListeners = vi.fn();
const mockUnregisterPushNotifications = vi.fn();

vi.mock('@/infrastructure/firebase/firebase', () => ({
  firebaseApp: { name: '[DEFAULT]' },
  auth: { get currentUser() { return mockCurrentUser.value; } },
}));

vi.mock('@/infrastructure/firebase/firestore', () => ({
  db: { type: 'firestore' },
}));

vi.mock('@/infrastructure/firebase/firebaseConfig', () => ({
  firebaseConfigured: true,
  missingFirebaseEnv: [],
}));

vi.mock('@/infrastructure/notifications/notificationService', () => ({
  deletePushDeviceToken: (...args: unknown[]) => mockDeletePushDeviceToken(...args),
}));

vi.mock('@/infrastructure/notifications/pushNotificationService', () => ({
  stopPushNotificationListeners: (...args: unknown[]) => mockStopPushNotificationListeners(...args),
  unregisterPushNotifications: (...args: unknown[]) => mockUnregisterPushNotifications(...args),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => mockIsNativePlatform(),
    getPlatform: () => mockGetPlatform(),
  },
}));

vi.mock('firebase/auth', () => ({
  browserLocalPersistence: { type: 'LOCAL' },
  createUserWithEmailAndPassword: (...args: unknown[]) => mockCreateUserWithEmailAndPassword(...args),
  getAdditionalUserInfo: (...args: unknown[]) => mockGetAdditionalUserInfo(...args),
  GoogleAuthProvider: class {
    setCustomParameters = vi.fn();
  },
  onAuthStateChanged: (...args: unknown[]) => mockOnAuthStateChanged(...args),
  sendPasswordResetEmail: (...args: unknown[]) => mockSendPasswordResetEmail(...args),
  setPersistence: (...args: unknown[]) => mockSetPersistence(...args),
  signInWithEmailAndPassword: (...args: unknown[]) => mockSignInWithEmailAndPassword(...args),
  signInWithPopup: (...args: unknown[]) => mockSignInWithPopup(...args),
  signOut: (...args: unknown[]) => mockSignOut(...args),
  updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
}));

vi.mock('firebase/firestore', () => ({
  doc: (db: unknown, collection: string, id: string) => mockDoc(db, collection, id),
  getDoc: (...args: unknown[]) => mockGetDoc(...args),
  serverTimestamp: () => mockServerTimestamp(),
  setDoc: (...args: unknown[]) => mockSetDoc(...args),
}));

const routerLinkStub = {
  template: '<a><slot /></a>',
  props: ['to'],
};

const ionInputStub = {
  template: '<input :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  props: ['modelValue'],
  emits: ['update:modelValue'],
};

const commonStubs = {
  RouterLink: routerLinkStub,
  IonInput: ionInputStub,
};

describe('Auth module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSetPersistence.mockResolvedValue(undefined);
    mockIsNativePlatform.mockReturnValue(false);
    mockGetPlatform.mockReturnValue('web');
    mockCurrentUser.value = null;
    mockGetDoc.mockResolvedValue({ exists: () => true, data: () => ({}) });
    useAuth().setUser(null);
  });

  test('loginWithEmail configures local persistence and signs in', async () => {
    const fakeUser = { uid: 'user-1', email: 'trader@example.com' };
    mockSignInWithEmailAndPassword.mockResolvedValue({ user: fakeUser });

    const user = await loginWithEmail('  trader@example.com  ', 'secret123');

    expect(mockSetPersistence).toHaveBeenCalled();
    expect(mockSignInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(), 'trader@example.com', 'secret123');
    expect(user).toEqual(fakeUser);
  });

  test('loginWithGoogle signs in on web and creates Firestore users/{uid} for new users', async () => {
    const googleUser = { uid: 'google-1', email: 'google@example.com', displayName: 'Google Trader' };
    mockSignInWithPopup.mockResolvedValue({ user: googleUser });
    mockGetAdditionalUserInfo.mockReturnValue({ isNewUser: true });
    mockSetDoc.mockResolvedValue(undefined);

    const user = await loginWithGoogle();

    expect(mockSignInWithPopup).toHaveBeenCalled();
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: 'users/google-1' },
      {
        uid: 'google-1',
        displayName: 'Google Trader',
        email: 'google@example.com',
        currency: 'USD',
        initialCapital: 0,
        createdAt: 'SERVER_TIMESTAMP',
        updatedAt: 'SERVER_TIMESTAMP',
      },
    );
    expect(user).toEqual(googleUser);
  });

  test('registerWithEmail creates auth user, updates profile, and writes Firestore users/{uid}', async () => {
    const fakeUser = { uid: 'user-42', email: 'alice@example.com' };
    mockCreateUserWithEmailAndPassword.mockResolvedValue({ user: fakeUser });
    mockUpdateProfile.mockResolvedValue(undefined);
    mockSetDoc.mockResolvedValue(undefined);

    const user = await registerWithEmail({
      displayName: '  Alice Trader  ',
      email: ' alice@example.com ',
      password: 'password123',
    });

    expect(mockUpdateProfile).toHaveBeenCalledWith(fakeUser, { displayName: 'Alice Trader' });
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: 'users/user-42' },
      {
        uid: 'user-42',
        displayName: 'Alice Trader',
        email: 'alice@example.com',
        currency: 'USD',
        initialCapital: 0,
        createdAt: 'SERVER_TIMESTAMP',
        updatedAt: 'SERVER_TIMESTAMP',
      },
    );
    expect(user).toEqual(fakeUser);
  });

  test('loginWithGoogle signs in on web and creates Firestore users/{uid} for new users', async () => {
    const googleUser = { uid: 'google-1', email: 'google@example.com', displayName: 'Google Trader' };
    mockSignInWithPopup.mockResolvedValue({ user: googleUser });
    mockGetAdditionalUserInfo.mockReturnValue({ isNewUser: true });
    mockSetDoc.mockResolvedValue(undefined);

    const user = await loginWithGoogle();

    expect(mockSignInWithPopup).toHaveBeenCalled();
    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: 'users/google-1' },
      {
        uid: 'google-1',
        displayName: 'Google Trader',
        email: 'google@example.com',
        currency: 'USD',
        initialCapital: 0,
        createdAt: 'SERVER_TIMESTAMP',
        updatedAt: 'SERVER_TIMESTAMP',
      },
    );
    expect(user).toEqual(googleUser);
  });

  test('resetPassword and logout delegate to Firebase Auth', async () => {
    mockSendPasswordResetEmail.mockResolvedValue(undefined);
    mockSignOut.mockResolvedValue(undefined);

    await resetPassword('  trader@example.com ');
    await logout();

    expect(mockSendPasswordResetEmail).toHaveBeenCalledWith(expect.anything(), 'trader@example.com');
    expect(mockSignOut).toHaveBeenCalled();
  });

  test('logout still signs out when Android push cleanup fails', async () => {
    mockCurrentUser.value = { uid: 'user-1' };
    mockGetPlatform.mockReturnValue('android');
    mockDeletePushDeviceToken.mockRejectedValue(new Error('network unavailable'));
    mockSignOut.mockResolvedValue(undefined);

    await logout();

    expect(mockUnregisterPushNotifications).toHaveBeenCalled();
    expect(mockSignOut).toHaveBeenCalled();
  });

  test('getAuthErrorMessage maps Firebase error codes cleanly', () => {
    expect(getAuthErrorMessage(new FirebaseError('auth/invalid-credential', 'bad'))).toBe(
      'Email ou mot de passe incorrect.',
    );
    expect(getAuthErrorMessage(new FirebaseError('auth/email-already-in-use', 'exists'))).toBe(
      'Un compte existe déjà avec cette adresse email.',
    );
    expect(getAuthErrorMessage(new FirebaseError('auth/weak-password', 'weak'))).toBe(
      'Choisissez un mot de passe d’au moins 6 caractères.',
    );
    expect(getAuthErrorMessage(new FirebaseError('not-found', 'database missing'))).toContain(
      'Créez la base Cloud Firestore',
    );
    expect(getAuthErrorMessage(new Error('firebase/not-configured'))).toContain('FIREBASE_SETUP.md');
  });

  test('authenticationGuard waits for initial Firebase state and protects private/guest routes', async () => {
    const persistedUser = { uid: 'persisted-1', email: 'persisted@example.com' };
    mockOnAuthStateChanged.mockImplementation((_auth, onUser: (u: unknown) => void) => {
      setTimeout(() => onUser(persistedUser), 0);
      return () => undefined;
    });

    const guestRoute = {
      fullPath: '/login',
      matched: [{ meta: { requiresGuest: true } }],
    } as unknown as RouteLocationNormalized;

    const privateRoute = {
      fullPath: '/dashboard',
      matched: [{ meta: { requiresAuth: true } }],
    } as unknown as RouteLocationNormalized;

    const fromRoute = {} as RouteLocationNormalized;

    const guestRedirect = await authenticationGuard(guestRoute, fromRoute, vi.fn());
    expect(guestRedirect).toEqual({ name: 'dashboard' });

    await useAuth().signOutUser();
    const privateRedirect = await authenticationGuard(privateRoute, fromRoute, vi.fn());
    expect(privateRedirect).toEqual({ name: 'login', query: { redirect: '/dashboard' } });
  });

  test('LoginForm validates fields and emits authenticated on success', async () => {
    const fakeUser = { uid: 'u1', email: 'trader@example.com' };
    mockSignInWithEmailAndPassword.mockResolvedValue({ user: fakeUser });

    const wrapper = mount(LoginForm, {
      global: { stubs: commonStubs },
    });

    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Veuillez entrer une adresse email valide.');

    const inputs = wrapper.findAll('input');
    await inputs[0].setValue('trader@example.com');
    await inputs[1].setValue('secret123');
    await wrapper.find('form').trigger('submit');
    await vi.waitFor(() => {
      expect(wrapper.emitted('authenticated')).toBeTruthy();
    });
  });

  test('LoginForm triggers Google login and emits authenticated on success', async () => {
    const googleUser = { uid: 'g-2', email: 'lazy@example.com', displayName: 'Lazy Trader' };
    mockSignInWithPopup.mockResolvedValue({ user: googleUser });
    mockGetAdditionalUserInfo.mockReturnValue({ isNewUser: false });

    const wrapper = mount(LoginForm, {
      global: { stubs: commonStubs },
    });

    await wrapper.find('.google-btn').trigger('click');
    await vi.waitFor(() => {
      expect(wrapper.emitted('authenticated')).toBeTruthy();
    });
  });

  test('RegisterForm validates password confirmation and emits registered on success', async () => {
    const fakeUser = { uid: 'u2', email: 'new@example.com' };
    mockCreateUserWithEmailAndPassword.mockResolvedValue({ user: fakeUser });
    mockUpdateProfile.mockResolvedValue(undefined);
    mockSetDoc.mockResolvedValue(undefined);

    const wrapper = mount(RegisterForm, {
      global: { stubs: commonStubs },
    });

    const inputs = wrapper.findAll('input');
    await inputs[0].setValue('Jean Trader');
    await inputs[1].setValue('new@example.com');
    await inputs[2].setValue('password123');
    await inputs[3].setValue('different123');
    await wrapper.find('form').trigger('submit');

    expect(wrapper.text()).toContain('Les deux mots de passe ne correspondent pas.');

    await inputs[3].setValue('password123');
    await wrapper.find('form').trigger('submit');
    await vi.waitFor(() => {
      expect(wrapper.emitted('registered')).toBeTruthy();
    });
  });

  test('ForgotPasswordForm validates email and displays reset confirmation', async () => {
    mockSendPasswordResetEmail.mockResolvedValue(undefined);

    const wrapper = mount(ForgotPasswordForm, {
      global: { stubs: commonStubs },
    });

    await wrapper.find('form').trigger('submit');
    expect(wrapper.text()).toContain('Veuillez entrer une adresse email valide.');

    await wrapper.find('input').setValue('trader@example.com');
    await wrapper.find('form').trigger('submit');
    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('un lien de réinitialisation a été envoyé');
    });
  });
});
