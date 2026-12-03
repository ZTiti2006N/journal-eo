# Journal Trading

Application mobile Ionic Vue destinée à tenir un journal personnel de trading. Elle ne passe aucun ordre auprès d’un broker.

## Technologies

- Vue 3, TypeScript, Ionic Vue 9 et Vite 8
- Firebase Authentication et Cloud Firestore
- Cloudinary pour les captures d’écran
- Capacitor 8 pour Android et les notifications natives
- Chart.js / vue-chartjs pour les futurs graphiques

## Architecture

- `src/views/` : toutes les pages Ionic Vue, organisées par fonctionnalité
- `src/router/` : routes et contrôle d’accès
- `src/components/` : composants visuels par fonctionnalité et partagés
- `src/services/`, `src/composables/`, `src/types/` : logique et contrats TypeScript
- `src/infrastructure/` : intégrations Firebase, Cloudinary et notifications
- `firestore.rules` : règles d’accès Firestore

Les pages métier de trades, statistiques et notifications sont des points d’intégration; les formulaires et requêtes métier restent à développer.

## Installation locale

Prérequis : Node.js pris en charge par Vite 8, npm et Git.

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Renseignez ensuite les variables dans `.env` en suivant [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) et [CLOUDINARY_SETUP.md](./CLOUDINARY_SETUP.md). Sans ces valeurs, l’interface de connexion reste accessible et affiche les variables Firebase manquantes.

## Vérifications

```powershell
npm run build
npm run test:unit
npm run test:e2e
```

## Android

Le projet Android natif Capacitor est présent dans `android/`. Consultez [ANDROID_BUILD.md](./ANDROID_BUILD.md) pour les prérequis et les étapes de compilation. La configuration Firebase Android (`google-services.json`) reste à ajouter localement.
