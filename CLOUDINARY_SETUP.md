# Configuration Cloudinary

Le téléversement utilise l’API officielle Cloudinary avec un unsigned upload preset. Aucun compte n’a été créé et aucune clé n’est incluse dans ce dépôt.

## Préparation

1. Créez un compte sur [Cloudinary](https://cloudinary.com/).
2. Dans les paramètres d’upload, créez un preset **Unsigned** dédié à Journal Trading.
3. Limitez le preset au dossier nécessaire et configurez-y les restrictions d’upload recommandées par Cloudinary.
4. Copiez les valeurs dans `.env` :

```dotenv
VITE_CLOUDINARY_CLOUD_NAME=
VITE_CLOUDINARY_UPLOAD_PRESET=
```

Le code accepte les fichiers JPEG, PNG et WEBP jusqu’à 5 Mo et ne retourne que l’URL `https` sécurisée. Ces vérifications côté client améliorent l’expérience, mais les restrictions du preset Cloudinary restent nécessaires côté service.

## Test et sécurité

Après configuration, redémarrez Vite et appelez `uploadTradeImage(file)` depuis le futur formulaire de transaction. La suppression d’images n’est pas exposée par le client : elle nécessite une signature calculée côté serveur ou un autre mécanisme privilégié.

Ne mettez jamais l’API Secret Cloudinary dans une variable `VITE_*` ou dans l’application mobile.
