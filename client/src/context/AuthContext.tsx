import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch, getStoredToken, setStoredToken } from '../lib/api';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  googleEnabled: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    preferredStream?: string;
  }) => Promise<{ user: User; verificationLinkPreview?: string }>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<{ user: User; googleEnabled?: boolean }>('/auth/me');
      setUser(res.user);
      if (typeof res.googleEnabled === 'boolean') setGoogleEnabled(res.googleEnabled);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    apiFetch<{ googleEnabled: boolean }>('/auth/config')
      .then((c) => setGoogleEnabled(c.googleEnabled))
      .catch(() => {});
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    preferredStream?: string;
  }) => {
    const res = await apiFetch<{ token: string; user: User; verificationLinkPreview?: string }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    setStoredToken(res.token);
    setUser(res.user);
    return { user: res.user, verificationLinkPreview: res.verificationLinkPreview };
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, googleEnabled, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
