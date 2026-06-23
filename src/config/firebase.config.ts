import * as admin from 'firebase-admin';

let initialized = false;

export function initFirebase() {
  if (initialized) return;

  const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  initialized = true;
}

export { admin };
