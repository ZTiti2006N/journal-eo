# Notifications

## Local reminders

Daily journal reminders are scheduled on the device with
`@capacitor/local-notifications`. The user must grant notification permission;
the reminder is disabled by default and can be configured from the Notifications
page. Local reminders do not require Firebase or a server.

Notification history is stored under
`users/{uid}/notifications`. New trades create a history item in the same
Firestore transaction as the trade and update to its sub-account's current
capital, so a failed transaction cannot leave those records out of sync.
Preferences are stored in
`users/{uid}/settings/notifications`.

## Android push notifications

The app can request Android notification permission, register through
`@capacitor/push-notifications`, listen for registration/receive/action events,
and save or refresh the FCM token under `users/{uid}/devices/{deviceId}`.
Disabling push or signing out removes the current device token from Firestore.

The Capacitor plugins are compatible with the project's Capacitor 8 runtime:
the lockfile resolves core 8.6.3, local-notifications 8.3.1, and
push-notifications 8.1.3; both plugins declare a peer requirement of core 8 or
newer.

Push delivery is **not configured by the app**. The repository currently has no
`android/app/google-services.json`, and no trusted sender/backend is configured.
To prepare Android registration, add the Android app (`com.journaltrading.app`)
to the Firebase project, place its downloaded `google-services.json` at
`android/app/google-services.json`, and sync/build the Android project. To send
push messages, add a trusted backend that reads the authenticated device-token
records and uses Firebase Admin SDK. Never add an FCM server key to the client.

After changing Firestore rules, deploy them with:

```powershell
firebase deploy --only firestore:rules --project journal-eo
```
