// src/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth"; // <-- On importe l'authentification
import { getFirestore } from "firebase/firestore";

//configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyA2cHDnLOrqK_Sd3BoyCBoQaY-04KufCdw",
  authDomain: "journal-eo.firebaseapp.com",
  projectId: "journal-eo",
  storageBucket: "journal-eo.firebasestorage.app",
  messagingSenderId: "1026993443964",
  appId: "1:1026993443964:web:0576aff5109dc7e57525f9",
  measurementId: "G-S2GT99L115"
};

// Initialiser Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
