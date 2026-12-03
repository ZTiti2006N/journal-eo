<template>
  <ion-page>
    <ion-content :fullscreen="true" class="custom-background">
      <div class="login-wrapper">

        <!-- En-tête -->
        <div class="header">
          <div class="logo-container">
            <span class="logo-text">Journal</span><span class="logo-accent">-Eo</span>
          </div>
        </div>

        <!-- Formulaire -->
        <div class="form-container">

          <!-- ÉTAPE 1 : Saisie de l'email -->
          <div v-if="step === 1">
            <p class="subtitle"> <span class="highlight">Connectez-vous</span> ou créez votre compte </p>

            <div class="input-group" :class="{ 'has-error': emailError }">
              <ion-input
                type="email"
                v-model="email"
                placeholder="Email"
                class="custom-input"
              ></ion-input>
              <ion-icon :icon="arrowForwardOutline" class="input-icon"></ion-icon>
            </div>

            <p v-if="emailError" class="error-text">{{ emailError }}</p>

            <ion-button expand="block" class="start-btn" @click="handleStart">
              Commencer
              <ion-icon slot="end" :icon="chevronForwardOutline"></ion-icon>
            </ion-button>
          </div>

          <!-- ÉTAPE 2 : Saisie du mot de passe -->
          <div v-if="step === 2">
            <p class="subtitle">Content de vous revoir ! <br> Entrez votre mot de passe pour <strong>{{ email }}</strong></p>

            <div class="input-group" :class="{ 'has-error': passwordError }">
              <ion-input
                type="password"
                v-model="password"
                placeholder="Mot de passe"
                class="custom-input"
              ></ion-input>
            </div>

            <p v-if="passwordError" class="error-text">{{ passwordError }}</p>

            <ion-button expand="block" class="start-btn" @click="handleLogin">
              Se connecter
              <ion-icon slot="end" :icon="logInOutline"></ion-icon>
            </ion-button>

            <p class="back-link" @click="step = 1">← Changer d'email</p>
          </div>

        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonPage, IonContent, IonInput, IonButton, IonIcon } from '@ionic/vue';
import { arrowForwardOutline, chevronForwardOutline, logInOutline } from 'ionicons/icons';
import { useRouter } from 'vue-router';

// Import Firebase
import { auth } from '@/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';

// Initialisation du routeur
const router = useRouter();

// Variables d'état
const step = ref(1); // 1 = Email, 2 = Mot de passe
const email = ref('');
const password = ref('');
const emailError = ref('');
const passwordError = ref('');

// Étape 1 : Vérifier le format de l'email et passer à l'étape 2
const handleStart = () => {
  emailError.value = '';
  const cleanEmail = email.value.trim();

  if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
    emailError.value = "Veuillez entrer un email valide (ex: test@mail.com).";
    return;
  }

  email.value = cleanEmail;
  step.value = 2; // On passe à l'écran du mot de passe
};

// Étape 2 : Connexion réelle avec Firebase
const handleLogin = async () => {
  passwordError.value = '';

  if (!password.value) {
    passwordError.value = "Veuillez entrer votre mot de passe.";
    return;
  }

  try {
    // Firebase vérifie les identifiants
    const userCredential = await signInWithEmailAndPassword(auth, email.value, password.value);
    console.log("Connexion réussie ! Bienvenue :", userCredential.user.email);

    // Redirection vers la page d'accueil
    router.push('/home');

  } catch (error: any) {
    console.error(error);
    if (error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
      passwordError.value = "Email ou mot de passe incorrect.";
    } else {
      passwordError.value = "Erreur de connexion. Réessayez.";
    }
  }
};
</script>

<style scoped>
.custom-background {
  --background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
  color: white;
}

.login-wrapper {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
  padding: 20px;
}

.header {
  text-align: center;
  margin-top: 10vh;
}

.logo-container {
  display: flex;
  justify-content: center;
  align-items: baseline;
  margin-bottom: 10px;
}

.logo-text {
  font-size: 3.5rem;
  font-weight: 900;
  color: #ffffff;
  letter-spacing: -2px;
}

.logo-accent {
  font-size: 3.5rem;
  font-weight: 900;
  color: #d4ff5a;
  letter-spacing: -2px;
}

.subtitle {
  color: #a0a0a0;
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 25px;
  text-align: center;
}

.subtitle .highlight {
  color: #d4ff5a;
  font-weight: 700;
}

.form-container {
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
  margin-top: 5vh;
}

.input-group {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 30px;
  padding: 0 15px;
  margin-bottom: 5px;
  transition: border-color 0.3s;
}

.input-group.has-error {
  border-color: #eb445a;
}

.custom-input {
  --color: white;
  --placeholder-color: #888;
  --padding-start: 10px;
  --padding-end: 10px;
  flex: 1;
}

.input-icon {
  color: #888;
  font-size: 20px;
}

.error-text {
  color: #eb445a;
  font-size: 0.85rem;
  margin-left: 15px;
  margin-bottom: 15px;
}

.start-btn {
  --background: #d4ff5a;
  --color: #000000;
  --border-radius: 30px;
  height: 55px;
  font-weight: 700;
  font-size: 1.1rem;
  margin-top: 10px;
}

.back-link {
  text-align: center;
  color: #a0a0a0;
  margin-top: 20px;
  font-size: 0.9rem;
  cursor: pointer;
  text-decoration: underline;
}
</style>
