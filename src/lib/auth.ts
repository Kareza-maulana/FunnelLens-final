declare global {
  interface Window {
    __FUNNELLENS_CONFIG__?: { apiBase?: string };
  }
}

export const API_BASE =
  (typeof window !== 'undefined' && window.__FUNNELLENS_CONFIG__?.apiBase?.replace(/\/+$/, '')) ||
  import.meta.env.PUBLIC_API_BASE ||
  'https://api-funnelens.bwx1y.my.id';

const ACCESS_KEY = 'fl_access_token';
const REFRESH_KEY = 'fl_refresh_token';

export function getTokens() {
  if (typeof window === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function setTokens(accessToken: string, refreshToken?: string | null) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

async function request<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (typeof data?.error === 'string' ? data.error : data?.error?.message) ||
      data?.message ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function login(email: string, password: string) {
  const res = await request<any>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  const accessToken =
    res?.data?.token?.key ||
    res?.data?.accessToken ||
    res?.accessToken ||
    (typeof res?.data?.token === 'string' ? res.data.token : null) ||
    (typeof res?.token === 'string' ? res.token : null);
  const refreshToken =
    res?.data?.refreshToken || res?.data?.token?.refreshToken || res?.refreshToken;
  if (!accessToken) throw new Error('Token tidak ditemukan pada respons login');
  setTokens(accessToken, refreshToken);
  return res;
}

export async function register(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  tenant: { name: string; address: string | null };
}) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyEmail(email: string, code: string) {
  return request('/api/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ email, code }),
  });
}

export async function resendVerification(email: string) {
  return request('/api/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function forgotPassword(email: string) {
  return request('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(payload: {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}) {
  return request('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function refreshAccessToken() {
  const { refreshToken } = getTokens();
  if (!refreshToken) throw new Error('No refresh token');
  const res = await request<any>('/api/auth/refresh', {
    method: 'POST',
    body: JSON.stringify({ refreshToken }),
  });
  const accessToken =
    res?.data?.token?.key ||
    res?.data?.accessToken ||
    res?.accessToken ||
    (typeof res?.data?.token === 'string' ? res.data.token : null);
  const newRefresh =
    res?.data?.refreshToken || res?.data?.token?.refreshToken || res?.refreshToken;
  if (accessToken) setTokens(accessToken, newRefresh);
  return accessToken as string;
}

export async function logout() {
  const { refreshToken } = getTokens();
  try {
    if (refreshToken) {
      await request('/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearTokens();
  }
}

export async function getProfile() {
  let { accessToken } = getTokens();
  if (!accessToken) throw new Error('Unauthenticated');
  try {
    return await request('/api/profile/', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  } catch {
    accessToken = await refreshAccessToken();
    return request('/api/profile/', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
  }
}
