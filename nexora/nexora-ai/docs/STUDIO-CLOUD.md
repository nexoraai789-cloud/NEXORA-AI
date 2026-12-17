# NEXORA AI Studio — cloud setup

NEXORA AI Studio works in two modes:

- **Local demo mode** (default): assistants are saved in `localStorage` under `nexora.studio.v1`. Share links work only in the same browser. This mode is **not private** and is not cloud storage.
- **Cloud mode**: Firebase Authentication, Firestore and Cloud Storage. Owner admin `nexoraai789@gmail.com` can read every assistant. Other signed-in users can read only their own records. Reference files stay private. Share links read a separate public profile record that never contains instructions or files.

No API keys are committed. The Firebase web config is a public client config, not a secret. Access is controlled by the rules in `firebase/firestore.rules` and `firebase/storage.rules`.

## 1. Create the Firebase project

1. Open <https://console.firebase.google.com> and create a project.
2. Add a **Web app** to the project.
3. Copy the web app config values.

## 2. Fill the config

Edit `assets/js/cloud-config.js` and paste the values into `firebase`:

```js
firebase: {
  apiKey: '...',
  authDomain: 'your-project.firebaseapp.com',
  projectId: 'your-project-id',
  storageBucket: 'your-project.firebasestorage.app',
  messagingSenderId: '...',
  appId: '...'
}
```

Keep `ownerEmail: 'nexoraai789@gmail.com'`.

## 3. Turn on Authentication

In Firebase Console → Build → Authentication → Sign-in method:

- Enable **Google**.
- Enable **Email link (passwordless sign-in)**.
- In Authentication → Settings → Authorized domains, add your site domain (for example `nexora-ai.example`) and your preview domain.

## 4. Create Firestore and publish rules

1. Build → Firestore Database → Create database.
2. Open the Rules tab and paste `firebase/firestore.rules`.
3. Publish.

Collections created by the app:

- `assistants/{id}`: private assistant record with owner UID, instructions, model and reference metadata.
- `shared/{shareId}`: public profile for a share link. It has no instructions and no file paths.

## 5. Create Cloud Storage and publish rules

1. Build → Storage → Get started.
2. Open the Rules tab and paste `firebase/storage.rules`.
3. Publish.

Files are stored at `assistants/{uid}/{assistantId}/{fileId}-{fileName}`. Only the uploader and the owner account can read them.

## 6. Use the owner admin

1. Open `/admin/studio.html`.
2. Sign in with Google as `nexoraai789@gmail.com`, or request an email sign-in link on that page.
3. The admin lists every assistant across users, with private instructions, reference file downloads, share status, edit and delete actions.

Only this email passes the owner check in the client and in the Firestore/Storage rules. Changing the email in the browser does not grant access.

## Notes

- The Studio test area can call a live AI model through the secure server endpoint. The provider key stays on the server. Local demo mode is always available. See `STUDIO-AI.md`.
- PDF text extraction uses the optional PDF.js script from cdnjs. If the script cannot load, the file still uploads and the rest of the assistant works.
- To remove cloud mode, clear the `firebase` fields in `cloud-config.js`. The Studio falls back to local demo mode.
