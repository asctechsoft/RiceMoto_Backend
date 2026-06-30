import * as fs from 'fs';
import * as path from 'path';

import * as admin from 'firebase-admin';

let initialized = false;

export function initFirebase() {
  if (initialized) return;

  admin.initializeApp({
    credential: admin.credential.cert(loadServiceAccount()),
  });

  initialized = true;
}

/// Resolves the Firebase service account from, in order:
///   1. FIREBASE_SERVICE_ACCOUNT — inline JSON string (Docker / prod secrets).
///   2. FIREBASE_SERVICE_ACCOUNT_PATH — path to a key file.
///   3. ricemoto-firebase-adminsdk.json in the project root (local dev default).
function loadServiceAccount(): admin.ServiceAccount {
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (inline && inline !== '{}') {
    return JSON.parse(inline);
  }

  const file =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    path.join(process.cwd(), 'ricemoto-firebase-adminsdk.json');
  if (fs.existsSync(file)) {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  }

  throw new Error(
    'Firebase service account not configured: set FIREBASE_SERVICE_ACCOUNT ' +
      '(inline JSON) or FIREBASE_SERVICE_ACCOUNT_PATH, or place ' +
      'ricemoto-firebase-adminsdk.json in the backend root.',
  );
}

export { admin };
