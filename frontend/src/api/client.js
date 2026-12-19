
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const REFRESH_KEY = 'quickkart_admin_refresh';

let authToken = null;
let unauthorizedHandler = () => {};
let refreshInFlight = null;

export function setAuthToken(token) {
  authToken = token || null;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function readErrorMessage(response) {
  const text = await response.text().catch(() => '');
  if (!text) return '';

  try {
    const data = JSON.parse(text);

    if (typeof data === 'string') return data;

    if (Array.isArray(data.errors) && data.errors.length) {
      return data.errors
        .map((e) => e.defaultMessage || e.message)
        .filter(Boolean)
        .join('. ');
    }

    return data.message || data.detail || data.error || '';
  } catch {
    return text;
  }
}

function storeRefreshToken(refreshToken) {
  if (refreshToken) {
    localStorage.setItem(REFRESH_KEY, refreshToken);
  }
}

export async function refreshSession() {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);

    if (!refreshToken) {
      throw new ApiError('Please sign in again.', 401);
    }

    const response = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      throw new ApiError('Please sign in again.', response.status);
    }

    const data = await response.json();
    setAuthToken(data.token);
    storeRefreshToken(data.refreshToken);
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
      await fetch(`${API_BASE}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Local sign-out still proceeds.
    }
  }

  setAuthToken(null);
  localStorage.removeItem(REFRESH_KEY);
}

async function request(path, { method = 'GET', body, auth = true, retry = true } = {}) {
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}/api/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the QuickKart server. Check that the backend is running on port 8080.',
      0
    );
  }

  if (response.ok) {
    if (response.status === 204) return null;

    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  if (auth && response.status === 401 && retry && localStorage.getItem(REFRESH_KEY)) {
    try {
      await refreshSession();
      return request(path, { method, body, auth, retry: false });
    } catch {
      unauthorizedHandler(401);
      throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
  }

  if (auth && (response.status === 401 || response.status === 403)) {
    unauthorizedHandler(response.status);

    throw new ApiError(
      response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : 'This action needs an admin account.',
      response.status
    );
  }

  const message = await readErrorMessage(response);
  throw new ApiError(
    message || `Request failed (${response.status})`,
    response.status
  );
}

const encode = encodeURIComponent;

export const api = {
  health: () => request('/health', { auth: false }),

  login: async (email, password) => {
    try {
      const data = await request('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      });
      storeRefreshToken(data.refreshToken);
      return data;
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        throw new ApiError(
          'That email and password do not match an account.',
          error.status
        );
      }

      throw error;
    }
  },

  listProducts: () => request('/products', { auth: false }),

  createProduct: (product) =>
    request('/products', { method: 'POST', body: product }),

  updateProduct: (id, product) =>
    request(`/products/${encode(id)}`, {
      method: 'PUT',
      body: product,
    }),

  deleteProduct: (id) =>
    request(`/products/${encode(id)}`, { method: 'DELETE' }),

  listOrders: () => request('/admin/orders'),

  updateOrderStatus: (id, status) =>
    request(`/admin/orders/${encode(id)}/status`, {
      method: 'PUT',
      body: { status },
    }),

  confirmCodPayment: (id) =>
    request(`/admin/orders/${encode(id)}/payment/confirm`, {
      method: 'PUT',
    }),

  // Inventory APIs
  listLowStockProducts: () =>
    request('/admin/inventory/low-stock'),

  updateInventory: (id, inventory) =>
    request(`/admin/inventory/${encode(id)}`, {
      method: 'PATCH',
      body: inventory,
    }),

  // Analytics APIs
  getAnalyticsSummary: () => request('/admin/analytics/summary'),
};
