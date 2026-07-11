import React, { createContext, useEffect, useState, ReactNode } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut as firebaseSignOut, User } from 'firebase/auth';
import { auth as firebaseAuthInstance } from '../firebase/config';
import api from '@/lib/api';
import { getAuthToken, setAuthToken, setRefreshToken, clearTokens } from '@/lib/tokenStore';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as Device from 'expo-device';


// Complete authentication sessions if redirected back to app
WebBrowser.maybeCompleteAuthSession();

interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  isLocal: boolean;
}

type AuthContextType = {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  signInDevBypass: (email: string) => Promise<any>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Helper to load user profile using current secure token from database
  const loadUserFromToken = async () => {
    try {
      const token = await getAuthToken();
      if (token) {
        const res = await api.get('/auth/me');
        if (res.data?.user) {
          const dbUser = res.data.user;
          setUser({
            uid: dbUser.id,
            email: dbUser.email,
            displayName: dbUser.display_name,
            role: dbUser.role,
            isLocal: true,
          });
          return true;
        }
      }
    } catch (err) {
      console.warn('[AuthContext] Failed to load user profile from token:', err);
    }
    return false;
  };

  useEffect(() => {
    const initAuth = async () => {
      // 1. First, check if we have a valid saved JWT token (Auto-Login)
      const hasSession = await loadUserFromToken();
      if (hasSession) {
        setLoading(false);
        return;
      }

      // 2. If no JWT session, fall back to monitoring Firebase auth state
      const unsubscribe = onAuthStateChanged(firebaseAuthInstance, async (currentUser) => {
        if (currentUser) {
          try {
            // Get ID token and sync with backend
            const idToken = await currentUser.getIdToken();
            const res = await api.post('/firebase-auth/verify-token', { idToken });
            const { token, refreshToken } = res.data;
            if (token) await setAuthToken(token);
            if (refreshToken) await setRefreshToken(refreshToken);
            await loadUserFromToken();
          } catch (e) {
            console.error('[AuthContext] Firebase sync with backend failed:', e);
            setUser(currentUser); // fallback to raw firebase user
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    };

    let unsub: any;
    initAuth().then((u) => {
      unsub = u;
    });

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      // 1. Attempt standard Firebase authentication
      const userCredential = await signInWithEmailAndPassword(firebaseAuthInstance, email, password);
      if (userCredential?.user) {
        const idToken = await userCredential.user.getIdToken();
        const res = await api.post('/firebase-auth/verify-token', { idToken });
        const { token, refreshToken } = res.data;
        if (token) await setAuthToken(token);
        if (refreshToken) await setRefreshToken(refreshToken);
        await loadUserFromToken();
      }
      return userCredential;
    } catch (e: any) {
      // 2. If Firebase email sign-in is disabled, automatically fall back to database-direct auth!
      if (e?.code === 'auth/operation-not-allowed') {
        console.log('[AuthContext] Firebase email auth disabled. Trying direct login...');
        const res = await api.post('/auth/login-with-email', { email, password });
        const { token, refreshToken, user: dbUser } = res.data;
        if (token) await setAuthToken(token);
        if (refreshToken) await setRefreshToken(refreshToken);
        await loadUserFromToken();
        return { user: { email }, isLocalFallback: true };
      }
      throw e;
    }
  };

  const signInWithGoogle = async () => {
    // Generate the redirect URL dynamically (works for both Expo Go and Standalone builds!)
    const redirectUri = Linking.createURL('auth');
    console.log('[AuthContext] Resolved redirectUri:', redirectUri);

    // Use the configured base URL directly for consistency across simulators and physical devices
    const host = api.defaults.baseURL;
    const authUrl = `${host}/firebase-auth/google-login?redirect_uri=${encodeURIComponent(redirectUri)}`;
    console.log('[AuthContext] Initiating Google Auth via WebBrowser:', authUrl);
    
    try {
      // Open in-app browser session to handle the OAuth redirect
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      
      if (result.type === 'success' && result.url) {
        console.log('[AuthContext] Redirect URL received:', result.url);
        const urlObj = Linking.parse(result.url);
        const idToken = urlObj.queryParams?.idToken;
        
        if (idToken) {
          console.log('[AuthContext] Google auth callback success. Exchanging token with backend...');
          const res = await api.post('/firebase-auth/verify-token', { idToken });
          const { token, refreshToken } = res.data;
          
          if (token) await setAuthToken(token);
          if (refreshToken) await setRefreshToken(refreshToken);
          
          await loadUserFromToken();
          return { success: true };
        }
      }
      throw new Error('Google authentication was cancelled or failed.');
    } catch (error) {
      console.error('[AuthContext] Google Auth error:', error);
      throw error;
    }
  };

  const signInDevBypass = async (email: string) => {
    console.log('[AuthContext] Initiating dev bypass login for email:', email);
    const res = await api.post('/auth/login-dev-bypass', { email });
    const { token, refreshToken } = res.data;
    
    if (token) await setAuthToken(token);
    if (refreshToken) await setRefreshToken(refreshToken);
    
    await loadUserFromToken();
    return res.data;
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(firebaseAuthInstance);
    } catch (e) {
      console.warn('[AuthContext] Firebase signOut failed:', e);
    }
    // Clean up local JWT tokens
    await clearTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signInWithGoogle, signInDevBypass, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
