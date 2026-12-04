<template>
  <ion-page>
    <AppHeader title="Profil et paramètres" />

    <ion-content class="ion-padding profile-content">
      <div class="profile-container">
        <div v-if="loadingProfile" class="state-card">
          <ion-spinner name="crescent" />
          <p>Chargement du profil…</p>
        </div>

        <div v-else-if="profileLoadError" class="state-card error-message" role="alert">
          <p>{{ profileLoadError }}</p>
          <ion-button size="small" @click="loadProfile">Réessayer</ion-button>
        </div>

        <template v-else-if="profile && user">
          <section class="identity-card">
            <div class="avatar">
              <img
                v-if="photoUrl && !photoUnavailable"
                :src="photoUrl"
                alt="Photo de profil"
                @error="photoUnavailable = true"
              />
              <span v-else>{{ initials }}</span>
            </div>
            <div class="identity-copy">
              <h1>{{ profile.displayName || 'Votre profil' }}</h1>
              <p>{{ user.email }}</p>
              <small>Gérez vos informations et vos préférences.</small>
            </div>
          </section>

          <section class="profile-card">
            <h2>Photo de profil</h2>
            <p class="section-description">JPG, JPEG, PNG ou WEBP, jusqu’à 5 Mo.</p>
            <input
              ref="photoInput"
              class="visually-hidden"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              :disabled="uploadingPhoto"
              @change="handlePhotoSelection"
            />
            <ion-button fill="outline" :disabled="uploadingPhoto" @click="photoInput?.click()">
              <ion-spinner v-if="uploadingPhoto" name="crescent" />
              <span v-else>{{ profile.photoURL ? 'Remplacer la photo' : 'Choisir une photo' }}</span>
            </ion-button>
            <div
              v-if="uploadingPhoto"
              class="progress-track"
              role="progressbar"
              :aria-valuenow="photoProgress"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span :style="{ width: `${photoProgress}%` }" />
            </div>
            <ion-button
              v-if="pendingPhoto && !uploadingPhoto"
              fill="outline"
              :disabled="savingPhoto"
              @click="persistUploadedPhoto"
            >
              {{ savingPhoto ? 'Enregistrement…' : 'Réessayer l’enregistrement de la photo' }}
            </ion-button>
            <p v-if="photoError" class="form-message error-message" role="alert">{{ photoError }}</p>
            <p v-if="photoSuccess" class="form-message success-message" role="status">{{ photoSuccess }}</p>
            <p v-if="replacedCloudinaryPhoto" class="section-description">
              Le remplacement ne supprime pas l’ancien fichier Cloudinary. Son nettoyage nécessite un backend sécurisé.
            </p>
          </section>

          <section class="profile-card">
            <h2>Informations personnelles</h2>
            <form class="profile-form" @submit.prevent="saveDetails">
              <label class="field">
                <span>Nom affiché</span>
                <input v-model="displayName" type="text" maxlength="80" autocomplete="name" required />
              </label>
              <p v-if="detailsError" class="form-message error-message" role="alert">{{ detailsError }}</p>
              <p v-if="detailsSuccess" class="form-message success-message" role="status">{{ detailsSuccess }}</p>
              <ion-button type="submit" expand="block" :disabled="savingDetails">
                <ion-spinner v-if="savingDetails" name="crescent" />
                <span v-else>Enregistrer les modifications</span>
              </ion-button>
            </form>
          </section>

          <section class="profile-card">
            <h2>Adresse email</h2>
            <p class="section-description">
              L’adresse ne change qu’après confirmation du lien envoyé à la nouvelle adresse.
            </p>
            <form class="profile-form" @submit.prevent="submitEmailChange">
              <label class="field">
                <span>Nouvelle adresse email</span>
                <input v-model="nextEmail" type="email" autocomplete="email" required />
              </label>
              <label v-if="hasPasswordSignIn" class="field">
                <span>Mot de passe actuel (réauthentification)</span>
                <input v-model="emailCurrentPassword" type="password" autocomplete="current-password" required />
              </label>
              <p v-else-if="!canChangeEmail" class="section-description">
                La réauthentification n’est pas disponible pour ce fournisseur dans cette version de l’application.
              </p>
              <p v-if="emailError" class="form-message error-message" role="alert">{{ emailError }}</p>
              <p v-if="emailSuccess" class="form-message success-message" role="status">{{ emailSuccess }}</p>
              <ion-button type="submit" expand="block" :disabled="changingEmail || !canChangeEmail">
                <ion-spinner v-if="changingEmail" name="crescent" />
                <span v-else>Envoyer le lien de confirmation</span>
              </ion-button>
            </form>
          </section>

          <section class="profile-card">
            <h2>Mot de passe</h2>
            <template v-if="hasPasswordSignIn">
              <form class="profile-form" @submit.prevent="submitPasswordChange">
                <label class="field">
                  <span>Mot de passe actuel</span>
                  <input v-model="currentPassword" type="password" autocomplete="current-password" required />
                </label>
                <label class="field">
                  <span>Nouveau mot de passe</span>
                  <input v-model="newPassword" type="password" minlength="6" autocomplete="new-password" required />
                </label>
                <label class="field">
                  <span>Confirmer le nouveau mot de passe</span>
                  <input v-model="confirmPassword" type="password" minlength="6" autocomplete="new-password" required />
                </label>
                <p v-if="passwordError" class="form-message error-message" role="alert">{{ passwordError }}</p>
                <p v-if="passwordSuccess" class="form-message success-message" role="status">{{ passwordSuccess }}</p>
                <ion-button type="submit" expand="block" :disabled="changingPassword">
                  <ion-spinner v-if="changingPassword" name="crescent" />
                  <span v-else>Modifier le mot de passe</span>
                </ion-button>
              </form>
            </template>
            <p v-else class="section-description">
              Ce compte utilise un fournisseur externe. Le mot de passe doit être modifié auprès de ce fournisseur.
            </p>
          </section>

          <section class="profile-card">
            <h2>Préférences de notifications</h2>
            <p v-if="notificationError" class="form-message error-message" role="alert">{{ notificationError }}</p>
            <p v-if="notificationSuccess" class="form-message success-message" role="status">
              {{ notificationSuccess }}
            </p>
            <p v-if="reminderWarning" class="form-message warning-message" role="status">
              Android a planifié le rappel avec une heure approximative, car l’accès aux alarmes exactes n’est pas
              accordé.
            </p>
            <NotificationSettings
              :preferences="notificationPreferences"
              :saving="loadingNotifications || savingNotifications"
              :local-notifications-available="localNotificationsAvailable"
              @save="saveNotifications"
            />
          </section>

          <section class="profile-card account-card">
            <h2>Compte</h2>
            <ion-button expand="block" fill="outline" :disabled="loggingOut" @click="handleLogout">
              <ion-spinner v-if="loggingOut" name="crescent" />
              <span v-else>Déconnexion</span>
            </ion-button>
            <p v-if="logoutError" class="form-message error-message" role="alert">{{ logoutError }}</p>
            <div class="deletion-notice">
              <h3>Suppression du compte</h3>
              <p>
                Cette action supprime définitivement votre compte d'accès. Les images déjà hébergées restent gérées
                séparément.
              </p>
              <ion-button
                expand="block"
                color="danger"
                fill="outline"
                :disabled="deletingAccount || loggingOut"
                @click="handleDeleteAccount"
              >
                <ion-spinner v-if="deletingAccount" name="crescent" />
                <span v-else>Supprimer mon compte</span>
              </ion-button>
              <p v-if="deleteAccountError" class="form-message error-message" role="alert">
                {{ deleteAccountError }}
              </p>
            </div>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { Capacitor } from '@capacitor/core';
import { deleteCurrentUserAccount } from '@/services/auth/authService';
import { IonButton, IonContent, IonPage, IonSpinner, onIonViewWillEnter } from '@ionic/vue';
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRouter } from 'vue-router';

import AppHeader from '@/components/shared/AppHeader.vue';
import NotificationSettings from '@/components/notifications/NotificationSettings.vue';
import { useAuth } from '@/composables/auth/useAuth';
import type { UserDocument } from '@/types/auth/auth.types';
import type { NotificationPreferences } from '@/types/notification.types';
import {
  cancelDailyJournalReminder,
  scheduleDailyJournalReminder,
} from '@/infrastructure/notifications/pushNotificationService';
import {
  getNotificationPreferences,
  saveNotificationPreferences,
} from '@/infrastructure/notifications/notificationService';
import {
  canReauthenticateForProfileEmail,
  changeAccountPassword,
  hasPasswordProvider,
  refreshUserProfile,
  requestEmailChange,
  saveProfileDetails,
  saveProfilePhoto,
} from '@/services/auth/profileService';
import { getAuthErrorMessage } from '@/services/auth/authService';
import { uploadTradeImage, validateTradeImage } from '@/services/cloudinary/cloudinaryService';

const router = useRouter();
const { user, signOutUser } = useAuth();

const profile = ref<UserDocument | null>(null);
const loadingProfile = ref(true);
const profileLoadError = ref('');
const displayName = ref('');
const savingDetails = ref(false);
const detailsError = ref('');
const detailsSuccess = ref('');

const nextEmail = ref('');
const emailCurrentPassword = ref('');
const changingEmail = ref(false);
const emailError = ref('');
const emailSuccess = ref('');

const currentPassword = ref('');
const newPassword = ref('');
const confirmPassword = ref('');
const changingPassword = ref(false);
const passwordError = ref('');
const passwordSuccess = ref('');

const photoInput = ref<HTMLInputElement | null>(null);
const photoPreviewUrl = ref('');
const photoProgress = ref(0);
const uploadingPhoto = ref(false);
const savingPhoto = ref(false);
const photoError = ref('');
const photoSuccess = ref('');
const photoUnavailable = ref(false);
const replacedCloudinaryPhoto = ref(false);
const pendingPhoto = ref<{ secureUrl: string; publicId: string } | null>(null);

const notificationPreferences = ref<NotificationPreferences>({
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
});
const loadingNotifications = ref(true);
const savingNotifications = ref(false);
const notificationError = ref('');
const notificationSuccess = ref('');
const reminderWarning = ref(false);

const loggingOut = ref(false);
const logoutError = ref('');
const deletingAccount = ref(false);
const deleteAccountError = ref('');

async function handleDeleteAccount(): Promise<void> {
  if (deletingAccount.value) {
    return;
  }

  const confirmed = window.confirm('Voulez-vous vraiment supprimer votre compte ? Cette action est irréversible.');
  if (!confirmed) {
    return;
  }

  deletingAccount.value = true;
  deleteAccountError.value = '';
  try {
    await deleteCurrentUserAccount();
    await router.replace({ name: 'login' });
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    deleteAccountError.value =
      code === 'auth/requires-recent-login'
        ? 'Par sécurité, veuillez vous déconnecter puis vous reconnecter avant de supprimer votre compte.'
        : errorText(error);
  } finally {
    deletingAccount.value = false;
  }
}
const hasPasswordSignIn = computed(() => (user.value ? hasPasswordProvider(user.value) : false));
const canChangeEmail = computed(() => (user.value ? canReauthenticateForProfileEmail(user.value) : false));
const localNotificationsAvailable = computed(() => Capacitor.isNativePlatform());
const photoUrl = computed(() => photoPreviewUrl.value || profile.value?.photoURL || user.value?.photoURL || '');
const initials = computed(() => {
  const source = profile.value?.displayName || user.value?.email || '?';
  return source
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
});

function getErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    return String(error.code);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '';
}

function errorText(error: unknown): string {
  const code = getErrorCode(error);
  const messages: Record<string, string> = {
    'firebase/not-configured': 'Firebase n’est pas configuré.',
    'profile/user-not-found': 'Le profil utilisateur est introuvable dans Firestore.',
    'profile/email-unavailable': 'Aucune adresse email n’est associée à ce compte.',
    'profile/display-name-too-long': 'Le nom du compte dépasse la longueur maximale autorisée.',
    'profile/photo-cleanup-list-invalid': 'Les références de nettoyage des anciennes photos sont invalides.',
    'profile/invalid-new-email':
      'Veuillez saisir une nouvelle adresse email valide et différente de l’adresse actuelle.',
    'profile/current-password-required': 'Veuillez saisir votre mot de passe actuel pour confirmer cette action.',
    'profile/reauthentication-unavailable':
      'La réauthentification n’est pas disponible pour ce compte sur cet appareil.',
    'profile/password-provider-required': 'Ce compte ne possède pas de connexion par mot de passe.',
    'profile/weak-password': 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
    'profile/auth-display-name-sync-failed':
      'Les paramètres sont enregistrés, mais le nom Firebase n’a pas pu être synchronisé.',
    'profile/auth-photo-sync-failed':
      'La photo est enregistrée dans le profil, mais sa synchronisation Firebase a échoué.',
    'cloudinary/unsupported-image-type': 'Format non autorisé. Choisissez JPG, JPEG, PNG ou WEBP.',
    'cloudinary/image-size-limit': 'La photo doit peser au maximum 5 Mo.',
    'cloudinary/not-configured': 'Cloudinary n’est pas configuré. Vérifiez le nom du cloud et le preset unsigned.',
    'notifications/native-platform-required': 'La modification des rappels locaux nécessite l’application native.',
    'notifications/permission-denied': 'La permission de notification a été refusée dans les réglages de l’appareil.',
    'notifications/invalid-reminder-time': 'Choisissez une heure de rappel valide.',
    'notifications/preferences-invalid': 'Les préférences de notification enregistrées sont invalides.',
    'auth/requires-recent-login': 'Veuillez vous reconnecter puis réessayer cette action.',
    'auth/invalid-credential': 'Le mot de passe actuel est incorrect.',
    'auth/wrong-password': 'Le mot de passe actuel est incorrect.',
    'auth/email-already-in-use': 'Cette adresse email est déjà utilisée par un autre compte.',
    'auth/invalid-email': 'Cette adresse email n’est pas valide.',
    'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
    'auth/network-request-failed': 'Erreur réseau. Vérifiez votre connexion puis réessayez.',
    'permission-denied': 'Accès Firestore refusé. Vérifiez les règles Firestore déployées.',
    unavailable: 'Le service est temporairement inaccessible. Réessayez plus tard.',
  };
  if (messages[code]) {
    return messages[code];
  }
  if (code) {
    return `Opération impossible (${code}).`;
  }
  return error instanceof Error ? error.message : getAuthErrorMessage(error);
}

async function loadProfile(): Promise<void> {
  const currentUser = user.value;
  if (!currentUser) {
    profile.value = null;
    loadingProfile.value = false;
    profileLoadError.value = 'Utilisateur non authentifié.';
    return;
  }

  loadingProfile.value = true;
  profileLoadError.value = '';
  notificationError.value = '';
  loadingNotifications.value = true;

  try {
    const loadedProfile = await refreshUserProfile(currentUser);
    if (!loadedProfile) {
      throw new Error('profile/user-not-found');
    }

    profile.value = loadedProfile;
    displayName.value = loadedProfile.displayName;
    nextEmail.value = currentUser.email ?? loadedProfile.email;
    photoUnavailable.value = false;
  } catch (error) {
    profileLoadError.value = errorText(error);
  } finally {
    loadingProfile.value = false;
  }

  try {
    notificationPreferences.value = await getNotificationPreferences(currentUser.uid);
  } catch (error) {
    notificationError.value = errorText(error);
  } finally {
    loadingNotifications.value = false;
  }
}

onIonViewWillEnter(() => {
  void loadProfile();
});

async function saveDetails(): Promise<void> {
  const currentUser = user.value;
  const currentProfile = profile.value;
  if (!currentUser || !currentProfile || savingDetails.value) {
    return;
  }

  const cleanName = displayName.value.trim();
  detailsError.value = '';
  detailsSuccess.value = '';
  if (!cleanName || cleanName.length > 80) {
    detailsError.value = 'Le nom doit contenir entre 1 et 80 caractères.';
    return;
  }
  savingDetails.value = true;
  try {
    await saveProfileDetails(currentUser, {
      displayName: cleanName,
    });
    profile.value = {
      ...currentProfile,
      displayName: cleanName,
    };
    detailsSuccess.value = 'Profil enregistré.';
  } catch (error) {
    if (getErrorCode(error) === 'profile/auth-display-name-sync-failed') {
      profile.value = {
        ...currentProfile,
        displayName: cleanName,
      };
    }
    detailsError.value = errorText(error);
  } finally {
    savingDetails.value = false;
  }
}

async function submitEmailChange(): Promise<void> {
  const currentUser = user.value;
  if (!currentUser || changingEmail.value) {
    return;
  }

  changingEmail.value = true;
  emailError.value = '';
  emailSuccess.value = '';
  try {
    await requestEmailChange(currentUser, nextEmail.value, emailCurrentPassword.value || undefined);
    emailCurrentPassword.value = '';
    emailSuccess.value =
      'Un lien de confirmation a été envoyé à la nouvelle adresse. Le profil sera synchronisé après validation.';
  } catch (error) {
    emailError.value = errorText(error);
  } finally {
    changingEmail.value = false;
  }
}

async function submitPasswordChange(): Promise<void> {
  const currentUser = user.value;
  if (!currentUser || changingPassword.value) {
    return;
  }

  passwordError.value = '';
  passwordSuccess.value = '';
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = 'La confirmation ne correspond pas au nouveau mot de passe.';
    return;
  }

  changingPassword.value = true;
  try {
    await changeAccountPassword(currentUser, currentPassword.value, newPassword.value);
    currentPassword.value = '';
    newPassword.value = '';
    confirmPassword.value = '';
    passwordSuccess.value = 'Mot de passe modifié.';
  } catch (error) {
    passwordError.value = errorText(error);
  } finally {
    changingPassword.value = false;
  }
}

async function handlePhotoSelection(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) {
    return;
  }

  photoError.value = '';
  photoSuccess.value = '';
  photoUnavailable.value = false;
  replacedCloudinaryPhoto.value = Boolean(profile.value?.photoURL?.includes('res.cloudinary.com'));
  try {
    validateTradeImage(file);
    if (photoPreviewUrl.value.startsWith('blob:')) {
      URL.revokeObjectURL(photoPreviewUrl.value);
    }
    photoPreviewUrl.value = URL.createObjectURL(file);
    uploadingPhoto.value = true;
    photoProgress.value = 0;
    pendingPhoto.value = await uploadTradeImage(file, (progress) => {
      photoProgress.value = progress;
    });
    await persistUploadedPhoto();
  } catch (error) {
    photoError.value = errorText(error);
  } finally {
    uploadingPhoto.value = false;
  }
}

async function persistUploadedPhoto(): Promise<void> {
  const currentUser = user.value;
  const currentProfile = profile.value;
  const uploadedPhoto = pendingPhoto.value;
  if (!currentUser || !currentProfile || !uploadedPhoto || savingPhoto.value) {
    return;
  }

  savingPhoto.value = true;
  photoError.value = '';
  photoSuccess.value = '';
  if (photoPreviewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(photoPreviewUrl.value);
  }
  photoPreviewUrl.value = uploadedPhoto.secureUrl;
  try {
    await saveProfilePhoto(currentUser, uploadedPhoto.secureUrl, uploadedPhoto.publicId);
    profile.value = {
      ...currentProfile,
      photoURL: uploadedPhoto.secureUrl,
      photoPublicId: uploadedPhoto.publicId,
    };
    pendingPhoto.value = null;
    photoSuccess.value = 'Photo de profil enregistrée.';
  } catch (error) {
    if (getErrorCode(error) === 'profile/auth-photo-sync-failed') {
      profile.value = {
        ...currentProfile,
        photoURL: uploadedPhoto.secureUrl,
        photoPublicId: uploadedPhoto.publicId,
      };
      pendingPhoto.value = null;
    }
    photoError.value = errorText(error);
  } finally {
    savingPhoto.value = false;
  }
}

async function saveNotifications(nextPreferences: NotificationPreferences): Promise<void> {
  const uid = user.value?.uid;
  if (!uid || savingNotifications.value) {
    return;
  }

  const previous = { ...notificationPreferences.value };
  const changed =
    nextPreferences.dailyReminderEnabled !== previous.dailyReminderEnabled ||
    nextPreferences.dailyReminderHour !== previous.dailyReminderHour ||
    nextPreferences.dailyReminderMinute !== previous.dailyReminderMinute;
  let localScheduleChanged = false;
  savingNotifications.value = true;
  notificationError.value = '';
  notificationSuccess.value = '';
  reminderWarning.value = false;

  try {
    if (localNotificationsAvailable.value) {
      if (nextPreferences.dailyReminderEnabled) {
        reminderWarning.value = await scheduleDailyJournalReminder(
          nextPreferences.dailyReminderHour,
          nextPreferences.dailyReminderMinute,
        );
      } else {
        await cancelDailyJournalReminder();
      }
      localScheduleChanged = true;
    } else if (changed) {
      throw new Error('notifications/native-platform-required');
    }

    await saveNotificationPreferences(uid, nextPreferences);
    notificationPreferences.value = { ...nextPreferences };
    notificationSuccess.value = 'Préférences de notifications enregistrées.';
  } catch (error) {
    if (localScheduleChanged) {
      try {
        if (previous.dailyReminderEnabled) {
          await scheduleDailyJournalReminder(previous.dailyReminderHour, previous.dailyReminderMinute);
        } else {
          await cancelDailyJournalReminder();
        }
      } catch (rollbackError) {
        notificationError.value = `${errorText(error)} Le rappel local n’a pas pu être rétabli (${errorText(rollbackError)}).`;
        savingNotifications.value = false;
        return;
      }
    }
    notificationError.value = errorText(error);
  } finally {
    savingNotifications.value = false;
  }
}

async function handleLogout(): Promise<void> {
  if (loggingOut.value) {
    return;
  }

  loggingOut.value = true;
  logoutError.value = '';
  try {
    await signOutUser();
    await router.replace({ name: 'login' });
  } catch (error) {
    logoutError.value = errorText(error);
  } finally {
    loggingOut.value = false;
  }
}

onBeforeUnmount(() => {
  if (photoPreviewUrl.value.startsWith('blob:')) {
    URL.revokeObjectURL(photoPreviewUrl.value);
  }
});
</script>

<style scoped>
.profile-content {
  --background: var(--jt-background);
}

.profile-container {
  display: grid;
  gap: 16px;
  max-width: 760px;
  margin: 0 auto;
  padding-bottom: 24px;
}

.identity-card,
.profile-card,
.state-card {
  padding: 18px;
  border: 1px solid var(--jt-border);
  border-radius: var(--jt-radius-lg);
  background: var(--jt-surface);
  color: var(--jt-text-primary);
}

.identity-card {
  display: flex;
  align-items: center;
  gap: 15px;
}

.avatar {
  display: grid;
  width: 68px;
  height: 68px;
  flex: 0 0 68px;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  background: var(--jt-accent-soft);
  color: var(--jt-accent);
  font-size: 1.35rem;
  font-weight: 800;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.identity-copy h1,
.profile-card h2 {
  margin: 0;
  color: var(--jt-text-primary);
}

.identity-copy h1 {
  font-size: 1.2rem;
}

.identity-copy p,
.identity-copy small,
.section-description,
.field small {
  color: var(--jt-text-secondary);
}

.identity-copy p {
  margin: 4px 0;
}

.identity-copy small,
.section-description,
.field small {
  font-size: 0.82rem;
  line-height: 1.5;
}

.profile-card {
  display: grid;
  gap: 13px;
}

.profile-card h2 {
  font-size: 1rem;
}

.section-description {
  margin: 0;
}

.profile-form {
  display: grid;
  gap: 13px;
}

.field {
  display: grid;
  gap: 7px;
  color: var(--jt-text-secondary);
  font-size: 0.87rem;
}

.field input,
.field select {
  width: 100%;
  min-height: 43px;
  padding: 10px 12px;
  border: 1px solid var(--jt-border);
  border-radius: 10px;
  background: var(--jt-surface-elevated);
  color: var(--jt-text-primary);
}

.field select option {
  background: var(--jt-surface);
}

.field input:focus,
.field select:focus {
  border-color: var(--jt-accent);
  outline: 2px solid var(--jt-accent-soft);
}

.form-message {
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.5;
}

.error-message {
  color: var(--jt-loss);
}

.success-message {
  color: var(--jt-profit);
}

.warning-message {
  color: #fcd34d;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

.progress-track {
  height: 7px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--jt-surface-elevated);
}

.progress-track span {
  display: block;
  height: 100%;
  background: var(--jt-accent);
  transition: width 0.15s ease;
}

.deletion-notice {
  display: grid;
  gap: 10px;
  padding-top: 16px;
  border-top: 1px solid var(--jt-border);
}

.deletion-notice h3 {
  margin: 0;
  color: var(--jt-loss);
  font-size: 0.95rem;
}

.deletion-notice p {
  margin: 0;
  color: var(--jt-text-secondary);
  font-size: 0.84rem;
  line-height: 1.5;
}

.state-card {
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}

.state-card p {
  margin: 0;
}

@media (max-width: 420px) {
  .identity-card,
  .profile-card {
    padding: 14px;
  }
}
</style>
