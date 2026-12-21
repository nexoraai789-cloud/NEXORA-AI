/*
  NEXORA AI — cloud configuration
  ---------------------------------------------------------------------------
  Fill the Firebase web config below to turn on cloud storage for NEXORA AI
  Studio. Firebase web config values are public client values, not secrets.
  Security comes from the rules in /firebase/firestore.rules and
  /firebase/storage.rules, not from hiding this file.

  Until the config is filled, Studio runs in local demo mode and keeps
  assistants in this browser only. See docs/STUDIO-CLOUD.md for setup steps.
*/
window.NEXORA_CONFIG = {
  ownerEmail: 'nexoraai789@gmail.com',
  firebase: {
    apiKey: 'AIzaSyBHtMVWNYr25ogCT424mPKm-zVPty6cmc',
    authDomain: 'nexora-ai-dcc27.firebaseapp.com',
    projectId: 'nexora-ai-dcc27',
    storageBucket: 'nexora-ai-dcc27.firebasestorage.app',
    messagingSenderId: '676529129810',
    appId: '1:676529129810:web:71b08e0f1a17e91c74928b'
  },
  studio: {
    maxFiles: 5,
    maxFileSizeMB: 10,
    acceptedExtensions: ['pdf', 'doc', 'docx', 'txt', 'md']
  },
  // Live AI test endpoint. The browser calls this same-origin path; the AI
  // provider key is set on the server only (see docs/STUDIO-AI.md).
  ai: {
    endpoint: '/api/chat',
    timeoutMs: 45000
  }
};
