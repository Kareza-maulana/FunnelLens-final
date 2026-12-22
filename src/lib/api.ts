import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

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

export function extractTokenPair(res: any): { accessToken: string | null; refreshToken: string | null } {
  const accessToken =
    res?.data?.token?.key ||
    res?.data?.accessToken ||
    res?.accessToken ||
    (typeof res?.data?.token === 'string' ? res.data.token : null) ||
    (typeof res?.token === 'string' ? res.token : null) ||
    null;
  const refreshToken =
    res?.data?.refreshToken || res?.data?.token?.refreshToken || res?.refreshToken || null;
  return { accessToken, refreshToken };
}

export function getErrorMessage(err: unknown, fallback = 'Permintaan gagal'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as any;
    const msg =
      (typeof data?.error === 'string' ? data.error : data?.error?.message) ||
      data?.message ||
      err.message;
    return msg || `${fallback} (${err.response?.status ?? 'network'})`;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

let refreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const { refreshToken } = getTokens();
    if (!refreshToken) throw new Error('No refresh token');
    const res = await axios.post(
      `${API_BASE}/api/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' } }
    );
    const { accessToken, refreshToken: newRefresh } = extractTokenPair(res.data);
    if (!accessToken) throw new Error('Failed to refresh token');
    setTokens(accessToken, newRefresh);
    return accessToken;
  })();
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

api.interceptors.request.use((config) => {
  const { accessToken } = getTokens();
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const url = config?.url || '';
    if (
      error.response?.status === 401 &&
      config &&
      !config._retried &&
      !url.includes('/api/auth/login') &&
      !url.includes('/api/auth/refresh')
    ) {
      config._retried = true;
      try {
        const token = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${token}`;
        return api.request(config);
      } catch {
        clearTokens();
      }
    }
    return Promise.reject(error);
  }
);

export async function apiGet<T = any>(url: string, params?: Record<string, any>): Promise<T> {
  const res = await api.get(url, { params });
  return (res.data?.data ?? res.data) as T;
}

export async function apiBlob(url: string, params?: Record<string, any>): Promise<Blob> {
  const res = await api.get(url, { params, responseType: 'blob' });
  return res.data as Blob;
}
