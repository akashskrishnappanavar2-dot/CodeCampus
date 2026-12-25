import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { getMyProfile } from '../services/api.ts';
import type { Profile } from '../types.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: Profile | null;
  isAdmin: boolean;
  loading: boolean;
  signingIn: boolean;
  authError: string | null;
  signIn: () => Promise<Profile | null>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncProfile = useCallback(async (): Promise<Profile | null> => {
    try {
      const p = await getMyProfile();
      setProfile(p);
      setAuthError(null);
      return p;
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Could not verify your college email account.';
      setProfile(null);
      setAuthError(msg);
      await logOut().catch(() => {});
      return null;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await syncProfile();
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [syncProfile]);

  const signIn = useCallback(async (): Promise<Profile | null> => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const credential = await signInWithGoogle();
      setFirebaseUser(credential.user);
      return await syncProfile();
    } catch (error: unknown) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError(null);
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pop-up was blocked by your browser. Please allow pop-ups for this site and try again.',
        );
      } else {
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Sign-in failed. Please try again.',
        );
      }
      return null;
    } finally {
      setSigningIn(false);
    }
  }, [syncProfile]);

  const signOut = useCallback(async () => {
    await logOut();
    setFirebaseUser(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await syncProfile();
    }
  }, [syncProfile]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isAdmin: profile?.role === 'admin',
        loading,
        signingIn,
        authError,
        signIn,
        signOut,
        clearAuthError,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
