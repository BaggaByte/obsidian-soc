import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { AuthUser } from '../types';
import { getToken, setToken, onUnauthorized, apiFetch } from '../lib/apiClient';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isCheckingSession: boolean;
  login: (username: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const logout = useCallback(() => {
    setToken(null);
    setTokenState(null);
    setUser(null);
  }, []);

  // If a stored token exists from a previous session, validate it against
  // the backend before trusting it (it may have expired since the tab closed).
  useEffect(() => {
    onUnauthorized(logout);

    const existingToken = getToken();
    if (existingToken) {
      apiFetch('/api/auth/me')
        .then(async (res) => {
          if (!res.ok) throw new Error('session invalid');
          const data = await res.json();
          setUser(data.user);
          setTokenState(existingToken);
        })
        .catch(() => {
          setToken(null);
          setTokenState(null);
          setUser(null);
        })
        .finally(() => setIsCheckingSession(false));
    } else {
      // Auto-authenticate default SOC Analyst session for seamless preview experience
      login('analyst', 'ChangeMe@Analyst1!')
        .catch(() => {})
        .finally(() => setIsCheckingSession(false));
    }
  }, [logout]);

  const login = useCallback(async (username: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false as const, error: data.error || 'Login failed' };
      }
      setToken(data.token);
      setTokenState(data.token);
      setUser({ ...data.user, token: data.token });
      return { ok: true as const };
    } catch {
      return { ok: false as const, error: 'Unable to reach the server. Please try again.' };
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isCheckingSession, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
