# Configuration Firebase

La configuration Firebase du code est optionnelle au démarrage. Aucun projet Firebase n’a été créé dans la console et aucune clé n’est incluse dans ce dépôt.

## 1. Créer le projet et l’application Web

1. Dans la [console Firebase](https://console.firebase.google.com/), créez un projet nommé `journal-trading`.
2. Ajoutez une application Web au projet.
3. Copiez les valeurs de configuration de l’application Web. Ce sont des paramètres clients; ne copiez jamais de clé privée ou de secret serveur.
4. Copiez `.env.example` vers `.env` et renseignez `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID` et `VITE_FIREBASE_APP_ID`.
5. Redémarrez Vite après toute modification de `.env`.

Les variables `VITE_*` sont intégrées au code client. N’y stockez que les paramètres publics de l’application Web Firebase, jamais des identifiants de service ou des secrets.

## 2. Activer l’authentification

1. Dans **Authentication > Sign-in method**, activez **Email/Password**.
2. Pour Google sur le Web, activez le fournisseur Google, choisissez l’adresse de support et ajoutez les domaines de développement et de production autorisés.
3. Google dans l’application Android requiert une configuration OAuth native (empreintes SHA-1/SHA-256 et identifiants OAuth). Le bouton actuel signale explicitement que cette configuration n’est pas encore fournie sur natif.

## 3. Créer Firestore

1. Dans **Firestore Database**, créez une base en mode production.
2. Choisissez soigneusement une région proche des utilisateurs; la région ne pourra pas être modifiée après création.
3. Les profils et préférences sont stockés sous `users/{uid}`. Les sous-comptes de trading sont dans la collection racine `tradingAccounts`; chaque document contient notamment `userId`, le numéro, le broker, le type, le capital initial et actuel, et la devise.
4. Les trades sont dans la collection racine `trades` et contiennent `userId` et `accountId`; les notifications restent dans `users/{uid}/notifications`.
5. Les anciennes données de trading stockées sous `users/{uid}/trades` ne sont pas migrées automatiquement. Elles ne sont plus lues par les nouveaux écrans; exportez-les avant toute suppression manuelle dans la console Firebase.

## 4. Publier règles et index

Installez Firebase CLI si nécessaire, connectez-vous et associez le projet Firebase créé. Déployez les règles et index du projet :

```powershell
firebase login
firebase use --add
firebase deploy --only firestore:rules,firestore:indexes
```

Les règles de [firestore.rules](./firestore.rules) limitent chaque utilisateur à ses propres documents et valident les champs principaux. Ne remplacez pas ces règles par une autorisation globale. Utilisez l’émulateur Firebase ou un projet de test avant toute mise en production.

## 5. Tester

```powershell
npm run dev
```

Testez la création de compte, la connexion, la déconnexion et la demande de réinitialisation. Si la configuration n’est pas renseignée, l’écran affiche les noms des variables manquantes et l’application ne tente pas d’initialiser Firebase.

Pour les notifications push, configurez également l’application Android avec Firebase Cloud Messaging et un mécanisme serveur sécurisé pour l’envoi. Ne placez jamais une clé de compte de service dans l’application.
