import {
  API_BASE,
  api,
  clearTokens,
  extractTokenPair,
  getErrorMessage,
  getTokens,
  refreshAccessToken,
  setTokens,
} from './api';

export { API_BASE, clearTokens, getErrorMessage, getTokens, refreshAccessToken, setTokens };

export async function login(email: string, password: string) {
  try {
    const res = await api.post('/api/auth/login', { email, password });
    const { accessToken, refreshToken } = extractTokenPair(res.data);
    if (!accessToken) throw new Error('Token tidak ditemukan pada respons login');
    setTokens(accessToken, refreshToken);
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Login gagal'));
  }
}

export async function register(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  tenant: { name: string; address: string | null };
}) {
  try {
    const res = await api.post('/api/auth/register', payload);
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Registrasi gagal'));
  }
}

export async function verifyEmail(email: string, code: string) {
  try {
    const res = await api.post('/api/auth/verify-email', { email, code });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Verifikasi gagal'));
  }
}

export async function resendVerification(email: string) {
  try {
    const res = await api.post('/api/auth/resend-verification', { email });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Gagal mengirim ulang kode'));
  }
}

export async function forgotPassword(email: string) {
  try {
    const res = await api.post('/api/auth/forgot-password', { email });
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Gagal mengirim kode reset'));
  }
}

export async function resetPassword(payload: {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}) {
  try {
    const res = await api.post('/api/auth/reset-password', payload);
    return res.data;
  } catch (err) {
    throw new Error(getErrorMessage(err, 'Reset password gagal'));
  }
}

export async function logout() {
  const { refreshToken } = getTokens();
  try {
    if (refreshToken) {
      await api.post('/api/auth/logout', { refreshToken });
    }
  } finally {
    clearTokens();
  }
}

export async function getProfile() {
  const { accessToken } = getTokens();
  if (!accessToken) throw new Error('Unauthenticated');
  const res = await api.get('/api/profile/');
  return res.data;
}
