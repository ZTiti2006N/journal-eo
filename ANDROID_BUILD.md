# Compilation Android

Le dépôt contient la configuration Capacitor, mais aucun projet Android généré ni fichier `google-services.json`.

## Prérequis

- Node.js et npm compatibles avec Vite 8 et Capacitor 8
- Android Studio et le SDK Android installés
- JDK pris en charge par la version d’Android Gradle Plugin utilisée par Capacitor
- Configuration Firebase et Cloudinary si les fonctions correspondantes doivent être testées

## Générer et synchroniser le projet natif

À exécuter une première fois à la racine :

```powershell
npm ci
npm run build
npm run android:add
npm run cap:sync
npm run android:open
```

Les modifications du code Web doivent être suivies de `npm run build` puis `npm run cap:sync`. Générez l’APK de débogage depuis Android Studio ou utilisez sa tâche Gradle `assembleDebug`.

## Notifications Firebase

Pour les notifications push, ajoutez le fichier `google-services.json` obtenu depuis la console Firebase dans le projet Android généré, configurez l’application Android et testez sur un appareil. Le dépôt ne contient pas ce fichier. Le plugin FCM fournit un token et reçoit les messages; l’envoi doit passer par un environnement serveur de confiance, jamais par une clé secrète embarquée.

Les notifications locales et push ne sont pas testables dans le navigateur. Vérifiez les permissions et comportements sur un appareil Android réel.
