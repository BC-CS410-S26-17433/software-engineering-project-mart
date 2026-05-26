/**
 * React context for the current MART user.
 *
 * Exposes the authenticated user (or `null` for guest mode), plus the
 * actions to sign up, sign in, sign out, and change password. The context
 * is also responsible for keeping `auth/scope.ts` in sync with the
 * current user id so the storage layer namespaces reads/writes correctly.
 */

/* eslint-disable react-refresh/only-export-components */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  authenticate,
  changePassword as changePasswordRepo,
  createUser,
  getUserById,
  AuthError,
  type PublicUser,
} from '../auth/userRepository';
import {
  clearSessionUserId,
  getSessionUserId,
  setSessionUserId,
} from '../auth/session';
import { GUEST_SCOPE, getScope, setScope } from '../auth/scope';

export type AuthStatus = 'loading' | 'guest' | 'authenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: PublicUser | null;
  isGuest: boolean;
  signUp: (username: string, password: string) => Promise<PublicUser>;
  signIn: (username: string, password: string) => Promise<PublicUser>;
  signOut: () => void;
  continueAsGuest: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<PublicUser | null>(null);

  // Rehydrate from sessionStorage on mount so a page reload inside the
  // same tab keeps the user signed in (sessionStorage survives reloads
  // but not tab close, matching the chosen session policy).
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const id = getSessionUserId();
      if (!id) {
        if (!cancelled) setStatus('guest');
        return;
      }
      const u = await getUserById(id);
      if (cancelled) return;
      if (u) {
        setScope(u.id);
        setUser(u);
        setStatus('authenticated');
      } else {
        // Stale session id (account deleted, DB cleared, etc.).
        clearSessionUserId();
        setStatus('guest');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const applySignedIn = useCallback((u: PublicUser) => {
    setScope(u.id);
    setSessionUserId(u.id);
    setUser(u);
    setStatus('authenticated');
  }, []);

  const signUp = useCallback(
    async (username: string, password: string) => {
      const u = await createUser({ username, password });
      applySignedIn(u);
      return u;
    },
    [applySignedIn],
  );

  const signIn = useCallback(
    async (username: string, password: string) => {
      const u = await authenticate({ username, password });
      applySignedIn(u);
      return u;
    },
    [applySignedIn],
  );

  const signOut = useCallback(() => {
    clearSessionUserId();
    setUser(null);
    setStatus('guest');
    if (getScope() !== GUEST_SCOPE) {
      setScope(GUEST_SCOPE);
    }
  }, []);

  const continueAsGuest = useCallback(() => {
    if (status === 'loading') {
      setStatus('guest');
    }
  }, [status]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) {
        throw new AuthError('Not signed in.', 'NOT_AUTHENTICATED');
      }
      await changePasswordRepo(user.id, currentPassword, newPassword);
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isGuest: status !== 'authenticated',
      signUp,
      signIn,
      signOut,
      continueAsGuest,
      changePassword,
    }),
    [status, user, signUp, signIn, signOut, continueAsGuest, changePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
};
