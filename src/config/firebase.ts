import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ENV, isFirebaseConfigured } from './env';

let app: FirebaseApp | null = null;
let auth: firebaseAuth.Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(ENV.FIREBASE) : getApp();

  try {
    const getReactNativePersistence = (firebaseAuth as Record<string, unknown>)
      .getReactNativePersistence as ((storage: typeof AsyncStorage) => firebaseAuth.Persistence) | undefined;

    if (getReactNativePersistence) {
      auth = firebaseAuth.initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });
    } else {
      auth = firebaseAuth.getAuth(app);
    }
  } catch {
    auth = firebaseAuth.getAuth(app);
  }

  db = getFirestore(app);
}

export { app, auth, db };
