import { useState, type FormEvent } from 'react';
import { login } from '../../lib/auth';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err?.message || 'Login gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="auth-form">
      <div className="auth-intro">
        <span className="auth-eyebrow">Selamat datang kembali</span>
        <h1 className="auth-title">Masuk ke akun Anda</h1>
        <p className="auth-sub">Lanjutkan memantau funnel iklan hingga closing.</p>
      </div>
      {error && <div className="msg-error" role="alert">{error}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@perusahaan.com"
        />
      </div>
      <div className="field">
        <div className="field-head">
          <label htmlFor="password">Password</label>
          <a href="/forgot-password">Lupa password?</a>
        </div>
        <div className="input-wrap">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
          />
          <button
            type="button"
            className="input-toggle"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 3l18 18M10.6 10.7a2 2 0 002.7 2.7M9.9 5.2A10.4 10.4 0 0112 5c5 0 8.6 4.2 9.8 6.2.2.5.2 1.1 0 1.6-.5.9-1.6 2.4-3.2 3.8M6.6 6.8C4.7 8.1 3.3 9.8 2.2 11.2a2.5 2.5 0 000 1.6C3.4 14.8 7 19 12 19c1.5 0 2.9-.4 4.1-1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M2.2 12.8a2.5 2.5 0 010-1.6C3.4 9.2 7 5 12 5s8.6 4.2 9.8 6.2a2.5 2.5 0 010 1.6C20.6 14.8 17 19 12 19s-8.6-4.2-9.8-6.2Z" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8"/></svg>
            )}
          </button>
        </div>
      </div>
      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Memproses...' : 'Masuk'}
      </button>
      <div className="auth-links">
        <span>Belum punya akun?</span>
        <a href="/register">Buat akun baru</a>
      </div>
    </form>
  );
}
