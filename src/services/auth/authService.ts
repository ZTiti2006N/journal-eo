import { Capacitor } from '@capacitor/core';
import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { User, Unsubscribe } from 'firebase/auth';

import type { RegisterInput } from '@/types/auth.types';
import { auth } from '@/infrastructure/firebase/firebase';
import { createUserProfile } from '@/infrastructure/firebase/firestore';

function requireAuth() {
  if (!auth) {
    throw new Error('firebase/not-configured');
  }

  return auth;
}

export async function registerWithEmail(input: RegisterInput): Promise<User> {
  const credentials = await createUserWithEmailAndPassword(requireAuth(), input.email.trim(), input.password);
  const displayName = input.displayName.trim();

  if (displayName) {
    await updateProfile(credentials.user, { displayName });
  }

  await createUserProfile(credentials.user, displayName);
  return credentials.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const credentials = await signInWithEmailAndPassword(requireAuth(), email.trim(), password);

  return credentials.user;
}

export async function logout(): Promise<void> {
  await signOut(requireAuth());
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(requireAuth(), email.trim());
}

export async function loginWithGoogle(): Promise<User> {
  if (Capacitor.isNativePlatform()) {
    throw new Error('auth/google-native-not-configured');
  }

  const credentials = await signInWithPopup(requireAuth(), new GoogleAuthProvider());
  const additionalInfo = getAdditionalUserInfo(credentials);

  if (additionalInfo?.isNewUser) {
    await createUserProfile(credentials.user, credentials.user.displayName ?? '');
  }

  return credentials.user;
}

export function observeAuthState(onUser: (user: User | null) => void, onError: (error: Error) => void): Unsubscribe {
  if (!auth) {
    onUser(null);
    return () => undefined;
  }

  return onAuthStateChanged(auth, onUser, onError);
}

export function getAuthErrorMessage(error: unknown): string {
  if (!(error instanceof FirebaseError)) {
    if (error instanceof Error && error.message === 'firebase/not-configured') {
      return 'La connexion Firebase n’est pas configurée. Consultez FIREBASE_SETUP.md.';
    }

    if (error instanceof Error && error.message === 'auth/google-native-not-configured') {
      return 'Google sur Android nécessite une configuration OAuth native. La connexion par email reste disponible.';
    }

    return 'Une erreur inattendue est survenue. Veuillez réessayer.';
  }

  switch (error.code) {
    case 'auth/invalid-email':
      return 'Cette adresse email n’est pas valide.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Email ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Un compte existe déjà avec cette adresse email.';
    case 'auth/weak-password':
      return 'Choisissez un mot de passe d’au moins 6 caractères.';
    case 'auth/too-many-requests':
      return 'Trop de tentatives. Veuillez réessayer plus tard.';
    case 'auth/popup-closed-by-user':
      return 'La fenêtre de connexion Google a été fermée.';
    default:
      return 'La connexion a échoué. Vérifiez la configuration Firebase puis réessayez.';
  }
}
