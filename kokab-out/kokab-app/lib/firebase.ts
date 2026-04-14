/**
 * lib/firebase.ts
 * ─────────────────────────────────────────────────────────
 * Firebase JS SDK — متوافق مع Expo Go بدون native build
 * يستخدم AsyncStorage للـ persistence
 */
import { initializeApp, getApps } from 'firebase/app';
import {
  initializeAuth,
  getAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey:            process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain:        process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:         process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:     process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId:             process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// تهيئة مرة واحدة فقط (منع التكرار في HMR)
const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApps()[0];

// Auth مع AsyncStorage persistence
let _auth: ReturnType<typeof initializeAuth>;
try {
  _auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  // already initialized
  _auth = getAuth(app);
}

export { app };
export const firebaseAuth = _auth;

// ── URL الـ Backend ───────────────────────────────────────
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

/** يجلب Firebase Auth token للمستخدم الحالي */
export async function getAuthToken(): Promise<string | null> {
  try {
    const user = firebaseAuth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

/** Fetch مع Authorization header تلقائي */
export async function authFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getAuthToken();
  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}
