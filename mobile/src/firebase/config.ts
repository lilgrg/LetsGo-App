// @ts-ignore
import { initializeApp, getApps, getApp, _getProvider } from 'firebase/app';
// @ts-ignore
import { initializeAuth, getAuth, browserLocalPersistence } from 'firebase/auth';
import * as authModule from 'firebase/auth';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Prevent duplicate initialization in React Native hot reload
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = (() => {
  // Check if Auth has already been initialized on this FirebaseApp instance
  try {
    const provider = _getProvider(app, 'auth');
    if (provider && provider.isInitialized()) {
      return getAuth(app);
    }
  } catch (e) {
    // Fall back to initialize if provider check fails
  }

  const getReactNativePersistence = (authModule as any).getReactNativePersistence;
  if (Platform.OS === 'web' || typeof getReactNativePersistence !== 'function') {
    return initializeAuth(app, {
      persistence: browserLocalPersistence,
    });
  } else {
    const appStorage = createAsyncStorage("app");
    return initializeAuth(app, {
      persistence: getReactNativePersistence(appStorage),
    });
  }
})();



