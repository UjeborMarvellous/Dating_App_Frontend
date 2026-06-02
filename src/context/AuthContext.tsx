import React, { createContext, useContext, useEffect, useState } from 'react';
import * as authService from '../services/api/auth';
import type { AuthUser } from '../services/api/auth';
import { getToken } from '../services/api/client';

interface AuthContextValue {
  user: AuthUser | null;
  /** Backend's view of whether this user has finished onboarding. null until known. */
  onboardingDone: boolean | null;
  /** False until the first hydration attempt completes, so consumers can tell "unknown" from "logged out". */
  authResolved: boolean;
  register: (email: string, password: string, turnstileToken: string) => Promise<void>;
  login: (email: string, password: string, turnstileToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);
  const [authResolved, setAuthResolved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getToken()) {
        if (!cancelled) setAuthResolved(true);
        return;
      }
      try {
        const session = await authService.me();
        if (cancelled) return;
        setUser(session.user);
        setOnboardingDone(session.onboardingDone);
      } catch {
        if (cancelled) return;
        // Token rejected (401 already cleared it inside the client) or network error — drop to logged-out.
        setUser(null);
        setOnboardingDone(null);
      } finally {
        if (!cancelled) setAuthResolved(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const register = async (email: string, password: string, turnstileToken: string) => {
    const session = await authService.register(email, password, turnstileToken);
    setUser(session.user);
    setOnboardingDone(session.onboardingDone);
  };

  const login = async (email: string, password: string, turnstileToken: string) => {
    const session = await authService.login(email, password, turnstileToken);
    setUser(session.user);
    setOnboardingDone(session.onboardingDone);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setOnboardingDone(null);
  };

  return (
    <AuthContext.Provider value={{ user, onboardingDone, authResolved, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
