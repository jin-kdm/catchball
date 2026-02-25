'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getCurrentUserId, getCurrentUser, logout as storeLogout } from './store';
import type { Profile } from './types';

interface AuthContextType {
  userId: string | null;
  user: Profile | null;
  refresh: () => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType>({
  userId: null,
  user: null,
  refresh: () => {},
  signOut: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [user, setUser] = useState<Profile | null>(null);
  const [mounted, setMounted] = useState(false);

  const refresh = useCallback(() => {
    setUserId(getCurrentUserId());
    setUser(getCurrentUser());
  }, []);

  useEffect(() => {
    refresh();
    setMounted(true);
  }, [refresh]);

  const signOut = useCallback(() => {
    storeLogout();
    setUserId(null);
    setUser(null);
  }, []);

  if (!mounted) return null;

  return (
    <AuthContext.Provider value={{ userId, user, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
