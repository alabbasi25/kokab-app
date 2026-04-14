// src/lib/firebase.ts
import * as admin from 'firebase-admin';
import * as dotenv from 'dotenv';

dotenv.config();

let initialized = false;

export function initFirebase(): void {
  if (initialized) return;

  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey,
    }),
  });

  initialized = true;
  console.log('✅ Firebase Admin initialized');
}

export const db = (): admin.firestore.Firestore => admin.firestore();
export const auth = (): admin.auth.Auth => admin.auth();
