'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getStoredToken, setStoredToken } from './api';
import { translations, Language } from './translations';

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'consumer' | 'business' | 'mediator' | 'admin';
  organization?: string;
  phone?: string;
  consent_data_processing: boolean;
  consent_ai_assistance: boolean;
}

export const DEMO_USERS = [
  {
    role: 'consumer' as const,
    label: 'Consumer',
    name: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    desc: 'Individual buyer with e-commerce refund claims',
  },
  {
    role: 'business' as const,
    label: 'Business',
    name: 'ElectroHub Electronics',
    email: 'operations@electrohub.com',
    desc: 'Retail vendor managing disputes & warranties',
  },
  {
    role: 'mediator' as const,
    label: 'Mediator',
    name: 'Dr. Arushi Malik',
    email: 'dr.arushi.malik@odr.university.edu',
    desc: 'Faculty & certified mediator supervising disputes',
  },
  {
    role: 'admin' as const,
    label: 'Admin',
    name: 'System Administrator',
    email: 'admin@settleit.org',
    desc: 'Platform compliance, ledger auditor & full access',
  },
];

export const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== 'false';

interface AuthContextType {
  user: User | null;
  token: string | null;
  language: Language;
  setLanguage: (lang: Language) => void;
  isLoading: boolean;
  isDemoMode: boolean;
  login: (email: string, password?: string) => Promise<void>;
  logout: () => void;
  switchDemoRole: (role: 'consumer' | 'business' | 'mediator' | 'admin') => Promise<void>;
  t: typeof translations['en'];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [language, setLanguageState] = useState<Language>('en');
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from storage; only auto-login demo persona when IS_DEMO_MODE is enabled
  useEffect(() => {
    const savedToken = getStoredToken();
    const savedLang = (localStorage.getItem('settleit_lang') as Language) || 'en';
    setLanguageState(savedLang);

    if (savedToken) {
      setToken(savedToken);
      api
        .getMe()
        .then((userData) => {
          setUser(userData);
        })
        .catch(() => {
          setStoredToken(null);
          setToken(null);
          if (IS_DEMO_MODE) {
            autoLoginDemo('priya.sharma@example.com');
          }
        })
        .finally(() => setIsLoading(false));
    } else if (IS_DEMO_MODE) {
      autoLoginDemo('priya.sharma@example.com');
    } else {
      setIsLoading(false);
    }
  }, []);

  const autoLoginDemo = async (email: string) => {
    try {
      const res = await api.login(email, 'Password123!');
      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } catch (e) {
      // Backend not yet reachable; set fallback persona in memory
      setUser({
        id: 'usr-c1',
        email: 'priya.sharma@example.com',
        full_name: 'Priya Sharma',
        role: 'consumer',
        consent_data_processing: true,
        consent_ai_assistance: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('settleit_lang', lang);
    }
  };

  const login = async (email: string, password: string = 'Password123!') => {
    setIsLoading(true);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.access_token);
      setToken(res.access_token);
      setUser(res.user);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  };

  const switchDemoRole = async (role: 'consumer' | 'business' | 'mediator' | 'admin') => {
    if (!IS_DEMO_MODE) return;
    const target = DEMO_USERS.find((d) => d.role === role);
    if (!target) return;
    await login(target.email, 'Password123!');
  };

  const t = translations[language];

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        language,
        setLanguage,
        isLoading,
        isDemoMode: IS_DEMO_MODE,
        login,
        logout,
        switchDemoRole,
        t,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
