import { Capacitor, registerPlugin } from '@capacitor/core';
import { FirebaseError } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import type { Unsubscribe, User } from 'firebase/auth';

import { auth } from '@/infrastructure/firebase/firebase';
import { deletePushDeviceToken } from '@/infrastructure/notifications/notificationService';
import {
  stopPushNotificationListeners,
  unregisterPushNotifications,
} from '@/infrastructure/notifications/pushNotificationService';
import { createUserDocument } from '@/services/auth/userService';
import type { RegisterInput } from '@/types/auth/auth.types';

let persistenceConfigured = false;

const FirebaseAuthentication = registerPlugin<{
  signInWithGoogle: () => Promise<{ credential?: { idToken?: string | null } | null }>;
  signOut: () => Promise<void>;
}>('FirebaseAuthentication');

function requireAuth() {
  if (!auth) {
    throw new Error('firebase/not-configured');
  }

  return auth;
}

async function ensureSessionPersistence() {
  const firebaseAuth = requireAuth();
  if (persistenceConfigured) {
    return firebaseAuth;
  }

  try {
    await setPersistence(firebaseAuth, browserLocalPersistence);
    persistenceConfigured = true;
  } catch {
    // Fallback to Firebase default persistence if browserLocalPersistence is unavailable in the runtime.
  }

  return firebaseAuth;
}

export async function registerWithEmail(input: RegisterInput): Promise<User> {
  const firebaseAuth = await ensureSessionPersistence();
  const credentials = await createUserWithEmailAndPassword(firebaseAuth, input.email.trim(), input.password);
  const displayName = input.displayName.trim();

  if (displayName) {
    await updateProfile(credentials.user, { displayName });
  }

  await createUserDocument(credentials.user, displayName);
  return credentials.user;
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const firebaseAuth = await ensureSessionPersistence();
  const credentials = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);

  return credentials.user;
}

export async function loginWithGoogle(): Promise<User> {
  const firebaseAuth = requireAuth();

  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    if (!idToken) {
      throw new Error('auth/google-native-no-id-token');
    }

    const credential = GoogleAuthProvider.credential(idToken);
    const credentials = await signInWithCredential(firebaseAuth, credential);
    await ensureSessionPersistence();

    const additionalInfo = getAdditionalUserInfo(credentials);
    if (additionalInfo?.isNewUser) {
      await createUserDocument(credentials.user, credentials.user.displayName ?? '');
    }

    return credentials.user;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  const credentials = await signInWithPopup(firebaseAuth, provider);
  await ensureSessionPersistence();

  const additionalInfo = getAdditionalUserInfo(credentials);
  if (additionalInfo?.isNewUser) {
    await createUserDocument(credentials.user, credentials.user.displayName ?? '');
  }

  return credentials.user;
}

export async function logout(): Promise<void> {
  const firebaseAuth = requireAuth();
  try {
    await stopPushNotificationListeners();
  } catch (error) {
    console.error('Unable to stop push notification listeners during logout.', error);
  }

  const uid = firebaseAuth.currentUser?.uid;
  if (uid && Capacitor.getPlatform() === 'android') {
    try {
      await deletePushDeviceToken(uid);
    } catch (error) {
      console.error('Unable to delete the Android push token during logout.', error);
    }
    try {
      await unregisterPushNotifications();
    } catch (error) {
      console.error('Unable to unregister Android push notifications during logout.', error);
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch (error) {
      console.error('Unable to sign out native FirebaseAuthentication.', error);
    }
  }

  await signOut(firebaseAuth);
}

export async function deleteCurrentUserAccount(): Promise<void> {
  const firebaseAuth = requireAuth();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser) {
    throw new Error('auth/no-current-user');
  }

  try {
    await stopPushNotificationListeners();
  } catch (error) {
    console.error('Unable to stop push notification listeners during account deletion.', error);
  }

  if (Capacitor.getPlatform() === 'android') {
    try {
      await deletePushDeviceToken(currentUser.uid);
    } catch (error) {
      console.error('Unable to delete the Android push token during account deletion.', error);
    }
    try {
      await unregisterPushNotifications();
    } catch (error) {
      console.error('Unable to unregister Android push notifications during account deletion.', error);
    }
  }

  await deleteUser(currentUser);

  if (Capacitor.isNativePlatform()) {
    try {
      await FirebaseAuthentication.signOut();
    } catch (error) {
      console.error('Unable to sign out native FirebaseAuthentication after account deletion.', error);
    }
  }
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(requireAuth(), email.trim());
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
    case 'auth/network-request-failed':
      return 'Erreur réseau. Vérifiez votre connexion internet et réessayez.';
    case 'auth/user-disabled':
      return 'Ce compte utilisateur a été désactivé.';
    case 'auth/operation-not-allowed':
      return 'Ce mode de connexion est désactivé dans Firebase.';
    case 'auth/requires-recent-login':
      return 'Veuillez vous reconnecter avant d’effectuer cette action.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'La fenêtre de connexion Google a été fermée.';
    case 'auth/popup-blocked':
      return 'La fenêtre de connexion Google a été bloquée par le navigateur.';
    case 'permission-denied':
      return 'Accès Firestore refusé. Vérifiez les règles de sécurité Firestore.';
    case 'not-found':
      return 'Base Firestore introuvable. Créez la base Cloud Firestore (default) dans le projet Firebase configuré.';
    case 'unavailable':
      return 'Service Firebase temporairement indisponible. Vérifiez votre connexion.';
    default:
      return 'La connexion a échoué. Vérifiez la configuration Firebase puis réessayez.';
  }
}
