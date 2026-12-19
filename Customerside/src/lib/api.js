
const API_BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api/v1`;
const REFRESH_KEY = 'qk_refresh';

let accessToken = null;
let refreshInFlight = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

function isAuthPath(path) {
  return path.startsWith('/auth/');
}

async function parseBody(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

function errorFrom(data, status) {
  return new Error(
    data?.message ||
    data?.error ||
    (typeof data === 'string' ? data : null) ||
    `Request failed (${status})`
  );
}

export async function refreshSession() {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);

    if (!refreshToken) {
      throw new Error('Please sign in again.');
    }

    const response = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    const data = await parseBody(response);

    if (!response.ok) {
      throw errorFrom(data, response.status);
    }

    setAccessToken(data.token);

    if (data.refreshToken) {
      localStorage.setItem(REFRESH_KEY, data.refreshToken);
    }

    return data;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function logoutSession() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);

  if (refreshToken) {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Local sign-out still proceeds.
    }
  }

  setAccessToken(null);
  localStorage.removeItem(REFRESH_KEY);
}

export function storeRefreshToken(refreshToken) {
  if (refreshToken) {
    localStorage.setItem(REFRESH_KEY, refreshToken);
  }
}

export async function apiRequest(path, options = {}, retry = true) {
  const headers = {
    'Content-Type': 'application/json',
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await parseBody(response);

  if (response.status === 401 && retry && !isAuthPath(path) && localStorage.getItem(REFRESH_KEY)) {
    try {
      await refreshSession();
      return apiRequest(path, options, false);
    } catch {
      setAccessToken(null);
      localStorage.removeItem(REFRESH_KEY);
      throw errorFrom(data, response.status);
    }
  }

  if (!response.ok) {
    throw errorFrom(data, response.status);
  }

  return data;
}

export function getApiItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.value)) return data.value;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}
