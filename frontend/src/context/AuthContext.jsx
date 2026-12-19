import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, logoutSession, refreshSession, setAuthToken, setUnauthorizedHandler } from '../api/client';

const SESSION_KEY = 'quickkart_admin_session';
const REFRESH_KEY = 'quickkart_admin_refresh';

const AuthContext = createContext(null);

function loadUser() {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY));
    if (!session?.user) return null;
    return session.user;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState(null);

  const persistUser = (nextUser) => {
    if (nextUser) {
      localStorage.setItem(SESSION_KEY, JSON.stringify({ user: nextUser }));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    setUser(nextUser);
  };

  const clearSession = useCallback((reason) => {
    setAuthToken(null);
    setToken(null);
    persistUser(null);
    localStorage.removeItem(REFRESH_KEY);
    setAuthError(reason || null);
  }, []);

  const logout = useCallback(async (reason) => {
    await logoutSession();
    clearSession(reason);
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler((status) => {
      if (status === 401) {
        logout('Your session has expired. Please sign in again.');
      }
    });
  }, [logout]);

  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      const refreshToken = localStorage.getItem(REFRESH_KEY);

      if (!refreshToken) {
        localStorage.removeItem(SESSION_KEY);
        persistUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const data = await refreshSession();
        if (cancelled) return;
        const nextUser = {
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role,
        };
        setToken(data.token);
        persistUser(nextUser);
      } catch {
        if (cancelled) return;
        clearSession();
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    restore();

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = async (email, password) => {
    setLoading(true);
    setAuthError(null);
    try {
      const response = await api.login(email.trim(), password);
      const nextUser = {
        id: response.id,
        name: response.name,
        email: response.email,
        role: response.role,
      };
      setAuthToken(response.token);
      setToken(response.token);
      persistUser(nextUser);
      return { success: true, user: nextUser };
    } catch (error) {
      setAuthError(error.message);
      return { success: false, error: error.message };
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(token),
        isAdmin: user?.role === 'ADMIN',
        loading,
        authReady,
        authError,
        login,
        logout: () => logout(),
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
