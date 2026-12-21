import { useState, type FormEvent } from 'react';
import { register } from '../../lib/auth';

export default function RegisterForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantAddress, setTenantAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok');
      return;
    }
    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        tenant: {
          name: tenantName.trim(),
          address: tenantAddress.trim() || null,
        },
      });
      window.location.href = `/verify-email?email=${encodeURIComponent(email.trim())}`;
    } catch (err: any) {
      setError(err?.message || 'Registrasi gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="auth-sub">Buat akun &amp; workspace baru</p>
      {error && <div className="msg-error">{error}</div>}
      <div className="field">
        <label htmlFor="fullName">Nama Lengkap</label>
        <input
          id="fullName"
          type="text"
          required
          maxLength={150}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          maxLength={150}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="tenantName">Nama Bisnis / Tenant</label>
        <input
          id="tenantName"
          type="text"
          required
          maxLength={200}
          value={tenantName}
          onChange={(e) => setTenantName(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="tenantAddress">Alamat Bisnis (opsional)</label>
        <input
          id="tenantAddress"
          type="text"
          value={tenantAddress}
          onChange={(e) => setTenantAddress(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="confirmPassword">Konfirmasi Password</label>
        <input
          id="confirmPassword"
          type="password"
          required
          minLength={6}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </div>
      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Mendaftar...' : 'Daftar'}
      </button>
      <div className="auth-links">
        <a href="/login">Sudah punya akun? Masuk</a>
      </div>
    </form>
  );
}
