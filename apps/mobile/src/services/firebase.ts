import {FirebaseApp, getApp, getApps, initializeApp} from 'firebase/app';
import {Auth, getAuth, initializeAuth} from 'firebase/auth';
import {Firestore, getFirestore} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {FIREBASE_CONFIG} from '@/config';

export function isFirebaseConfigured(): boolean {
  const key = FIREBASE_CONFIG.apiKey;
  return Boolean(
    key &&
      key !== 'undefined' &&
      key !== 'your-api-key' &&
      FIREBASE_CONFIG.authDomain &&
      FIREBASE_CONFIG.appId,
  );
}

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;

export function getFirebaseApp(): FirebaseApp {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase is not configured. Set FIREBASE_* in src/config.ts');
  }
  if (app) return app;
  app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
  return app;
}

export function getFirebaseAuth(): Auth {
  if (auth) return auth;
  const firebaseApp = getFirebaseApp();
  try {
    // RN persistence lives under the react-native entry in firebase/auth
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const {getReactNativePersistence} = require('firebase/auth');
    auth = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    auth = getAuth(firebaseApp);
  }
  return auth;
}

export function getFirebaseDb(): Firestore {
  if (!db) db = getFirestore(getFirebaseApp());
  return db;
}

export const USERS_COLLECTION = 'users';
