# Firebase Setup for the Shared Wish Wall

The wish wall uses Cloud Firestore so postcards appear on every device. RSVPs still use EmailJS and a local `localStorage` backup.

## 1. Enable Firestore

1. Open your existing Firebase project.
2. Go to **Build → Firestore Database**.
3. Click **Create database**, choose production mode, and select a location.
4. Create a collection named `wedding_wishes` if it is not there yet.

## 2. Add the web config

Copy the values from **Project settings → Your apps → Web app → SDK setup and configuration** into `.env.local`:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

These web config values are safe to ship in the client bundle. Restart the dev server after changing them.

## 3. Set Firestore rules

Paste these rules in **Firestore Database → Rules**, then publish:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /wedding_wishes/{wish} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['name', 'message', 'location', 'submittedAt', 'visibility'])
        && request.resource.data.keys().hasOnly(['name', 'message', 'location', 'submittedAt', 'visibility'])
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0
        && request.resource.data.name.size() <= 80
        && request.resource.data.message is string
        && request.resource.data.message.size() > 0
        && request.resource.data.message.size() <= 1000
        && request.resource.data.location is string
        && request.resource.data.location.size() <= 80
        && request.resource.data.submittedAt is string
        && request.resource.data.visibility == 'public';
      allow update, delete: if false;
    }
  }
}
```

Only public wishes are stored; private wishes go to email instead. Anyone with the link can read the wall, but nobody can edit or delete existing wishes from the site.

## 4. Existing test postcards

Old postcards stored in browser `localStorage` are no longer read. The Firestore wall starts empty; clear the browser data only if you also want to reset an RSVP backup.
