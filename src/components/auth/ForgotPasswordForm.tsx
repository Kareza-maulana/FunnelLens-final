import { useState, type FormEvent } from 'react';
import { forgotPassword } from '../../lib/auth';

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await forgotPassword(email.trim());
      setSuccess('Kode reset password dikirim ke email Anda.');
      setTimeout(() => {
        window.location.href = `/reset-password?email=${encodeURIComponent(email.trim())}`;
      }, 1000);
    } catch (err: any) {
      setError(err?.message || 'Gagal mengirim kode reset');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="auth-sub">Minta kode reset password ke email Anda</p>
      {error && <div className="msg-error">{error}</div>}
      {success && <div className="msg-success">{success}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Mengirim...' : 'Kirim Kode Reset'}
      </button>
      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
        <a href="/reset-password">Sudah punya kode?</a>
      </div>
    </form>
  );
}
