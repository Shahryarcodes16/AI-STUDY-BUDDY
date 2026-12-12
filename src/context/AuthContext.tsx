import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { isFirebaseConfigured } from '../config/env';
import { AppUser } from '../types';

const USER_CACHE_KEY = '@ai_study_buddy_user';

interface AuthContextValue {
  user: AppUser | null;
  isLoading: boolean;
  firebaseReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  enterLocalPreview: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        const cached = await AsyncStorage.getItem(USER_CACHE_KEY);
        if (cached) {
          setUser(JSON.parse(cached));
        }
      } catch {
        // Ignore cache read errors
      }

      if (auth) {
        unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
          if (fbUser) {
            const mapped: AppUser = {
              uid: fbUser.uid,
              email: fbUser.email ?? '',
              displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
            };
            setUser(mapped);
            await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(mapped)).catch(() => {});
          } else {
            setUser((prev) => (prev?.uid === 'local-preview-user' ? prev : null));
            await AsyncStorage.removeItem(USER_CACHE_KEY).catch(() => {});
          }
          setIsLoading(false);
        });
      } else {
        setIsLoading(false);
      }
    })();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase is not configured. Add your Firebase keys to .env first.');
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) {
      throw new Error('Firebase is not configured. Add your Firebase keys to .env first.');
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const cleanName = name.trim() || 'Student';
      await updateProfile(cred.user, { displayName: cleanName });

      const mapped: AppUser = {
        uid: cred.user.uid,
        email: cred.user.email ?? email.trim(),
        displayName: cleanName,
      };
      setUser(mapped);
      await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(mapped)).catch(() => {});

      if (db) {
        await setDoc(
          doc(db, 'users', cred.user.uid),
          {
            displayName: cleanName,
            email: mapped.email,
            createdAt: Date.now(),
          },
          { merge: true }
        ).catch(() => {});
      }
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const forgotPassword = useCallback(async (email: string) => {
    if (!auth) {
      throw new Error('Firebase is not configured. Add your Firebase keys to .env first.');
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapAuthError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    setUser(null);
    await AsyncStorage.removeItem(USER_CACHE_KEY).catch(() => {});
  }, []);

  const enterLocalPreview = useCallback(async () => {
    const previewUser: AppUser = {
      uid: 'local-preview-user',
      email: 'student@studybuddy.local',
      displayName: 'Study Buddy Student',
    };
    setUser(previewUser);
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(previewUser)).catch(() => {});
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        firebaseReady: isFirebaseConfigured,
        login,
        signup,
        forgotPassword,
        logout,
        enterLocalPreview,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
