
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

const API_URL = "http://localhost:8080/api/v1/auth";
const REFRESH_KEY = "quickkart_refresh";
const USER_KEY = "quickkart_user";
const LEGACY_TOKEN_KEY = "quickkart_token";

let inMemoryAccessToken = null;
let refreshInFlight = null;

function readStoredUser() {
  try {
    const savedUser = localStorage.getItem(USER_KEY);
    if (!savedUser) return null;
    const parsed = JSON.parse(savedUser);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const { token, refreshToken, ...profile } = parsed;
    return profile.name ? profile : null;
  } catch {
    return null;
  }
}

async function parseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(readStoredUser);
  const [authReady, setAuthReady] = useState(false);

  const persistProfile = (profile) => {
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    setUser(profile);
  };

  const applyAuth = useCallback((data) => {
    inMemoryAccessToken = data.token;
    setToken(data.token);

    if (data.refreshToken) {
      localStorage.setItem(REFRESH_KEY, data.refreshToken);
    }

    localStorage.removeItem(LEGACY_TOKEN_KEY);

    const profile = {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
    };

    persistProfile(profile);
    return data;
  }, []);

  const clearAuth = useCallback(() => {
    inMemoryAccessToken = null;
    setToken(null);
    setUser(null);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }, []);

  const refreshSession = useCallback(async () => {
    if (refreshInFlight) return refreshInFlight;

    refreshInFlight = (async () => {
      const refreshToken = localStorage.getItem(REFRESH_KEY);

      if (!refreshToken) {
        throw new Error("Please login again.");
      }

      const response = await fetch(`${API_URL}/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await parseJson(response);

      if (!response.ok) {
        throw new Error(data?.message || "Please login again.");
      }

      return applyAuth(data);
    })().finally(() => {
      refreshInFlight = null;
    });

    return refreshInFlight;
  }, [applyAuth]);

  useEffect(() => {
    localStorage.removeItem(LEGACY_TOKEN_KEY);

    const refreshToken = localStorage.getItem(REFRESH_KEY);

    if (!refreshToken) {
      setAuthReady(true);
      return undefined;
    }

    let cancelled = false;

    refreshSession()
      .catch(() => {
        if (!cancelled) clearAuth();
      })
      .finally(() => {
        if (!cancelled) setAuthReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [clearAuth, refreshSession]);

  const login = async (email, password) => {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await parseJson(response);

    if (!response.ok) {
      throw new Error(data?.message || "Login failed");
    }

    applyAuth(data);
    return data;
  };

  const register = async (name, email, password) => {
    const response = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await parseJson(response);

    if (!response.ok) {
      throw new Error(data?.message || "Registration failed");
    }

    applyAuth(data);
    return data;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);

    if (refreshToken) {
      try {
        await fetch(`${API_URL}/logout`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // Client still signs out locally if the network call fails.
      }
    }

    clearAuth();
  };

  const authFetch = async (url, options = {}, retry = true) => {
    const headers = {
      ...options.headers,
    };

    const accessToken = inMemoryAccessToken || token;

    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 && retry && localStorage.getItem(REFRESH_KEY)) {
      try {
        await refreshSession();
        return authFetch(url, options, false);
      } catch {
        clearAuth();
      }
    }

    return response;
  };

  const authHeaders = () => ({
    Authorization: `Bearer ${inMemoryAccessToken || token}`,
  });

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        authReady,
        isAuthenticated: Boolean(token),
        login,
        register,
        logout,
        authHeaders,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
