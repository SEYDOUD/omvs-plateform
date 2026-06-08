'use client';

import { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Cookies from 'js-cookie';
import { api } from '@/lib/api';
import type { AuthUser, AuthContextType, RegisterData } from '@/types/auth';

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Rehydrate depuis les cookies au chargement
  useEffect(() => {
    const token = Cookies.get('token');
    const userStr = Cookies.get('user');
    if (token && userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch {
        Cookies.remove('token');
        Cookies.remove('user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user: userData } = data;

    Cookies.set('token', accessToken, { expires: 1 / 96 });       // ~15 min
    Cookies.set('refreshToken', refreshToken, { expires: 7 });     // 7 jours
    Cookies.set('user', JSON.stringify(userData), { expires: 7 });
    setUser(userData);

    // Redirection par rôle
    if (userData.role === 'ADMIN') {
      router.push('/admin/dashboard');
    } else if (userData.role === 'DOCUMENTALISTE') {
      router.push('/dashboard');
    } else {
      router.push('/');
    }
  }, [router]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // On déconnecte quand même côté client
    }
    Cookies.remove('token');
    Cookies.remove('refreshToken');
    Cookies.remove('user');
    setUser(null);
    router.push('/login');
  }, [router]);

  const register = useCallback(async (data: RegisterData) => {
    const { data: res } = await api.post('/auth/register', data);
    const { accessToken, refreshToken, user: userData } = res;

    Cookies.set('token', accessToken, { expires: 1 / 96 });
    Cookies.set('refreshToken', refreshToken, { expires: 7 });
    Cookies.set('user', JSON.stringify(userData), { expires: 7 });
    setUser(userData);
    router.push('/dashboard');
  }, [router]);

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      logout,
      register,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
