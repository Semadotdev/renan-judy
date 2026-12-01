# Firebase Setup for the Shared Wish Wall and Admin Dashboard

Postcards and RSVPs are stored in Cloud Firestore so they appear on every device. EmailJS still sends submission emails from the site, and RSVPs keep a `localStorage` backup.

The `/admin` page is public because no login was requested. Anyone who finds that URL can read every RSVP and every wish, including private ones. Do not link it from the invitation.

## 1. Enable Firestore

1. Open your existing Firebase project.
2. Go to **Build → Firestore Database**.
3. Click **Create database**, choose production mode, and select a location.
4. Create collections named `wedding_wishes` and `wedding_rsvps` if they are not there yet.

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
        && request.resource.data.visibility in ['public', 'private'];
      allow update, delete: if false;
    }

    match /wedding_rsvps/{rsvp} {
      allow read: if true;
      allow create: if request.resource.data.keys().hasAll(['name', 'attending', 'guests', 'message', 'submittedAt'])
        && request.resource.data.keys().hasOnly(['name', 'attending', 'guests', 'message', 'submittedAt'])
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0
        && request.resource.data.name.size() <= 80
        && request.resource.data.attending in ['yes', 'no']
        && request.resource.data.guests is int
        && request.resource.data.guests >= 0
        && request.resource.data.guests <= 20
        && request.resource.data.message is string
        && request.resource.data.message.size() <= 1000
        && request.resource.data.submittedAt is string;
      allow update: if request.resource.data.diff(resource.data).affectedKeys().hasOnly(['guests'])
        && request.resource.data.guests is int
        && request.resource.data.guests >= 0
        && request.resource.data.guests <= 20;
      allow delete: if false;
    }
  }
}
```

Anyone with the link can read both collections and change only the `guests` field of an RSVP. The admin page has no authentication, so anyone with the Firebase config can edit guest counts; add auth before publishing these rules if that is a concern.

## 4. Create the wish wall index

The public wish wall filters by `visibility` and sorts by newest first. Create a composite index in **Firestore Database → Indexes → Composite**:

- Collection ID: `wedding_wishes`
- `visibility`: Ascending
- `submittedAt`: Descending
- Query scope: Collection

If the index is missing, Firestore shows a link in the browser console that creates it automatically.

## 5. Admin dashboard

The dashboard lives at `/admin`. `vercel.json` rewrites that path to `/index.html` so direct visits and refreshes work on Vercel.

It shows:

- total replies, attending, declined, and expected guest count
- all RSVPs with search and CSV export
- all wishes with visibility filter, search, and CSV export

## 6. Existing test postcards

Old postcards stored in browser `localStorage` are no longer read. The Firestore wall starts empty; clear the browser data only if you also want to reset an RSVP backup.
