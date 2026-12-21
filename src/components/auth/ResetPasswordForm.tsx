import { useEffect, useState, type FormEvent } from 'react';
import { resetPassword } from '../../lib/auth';

export default function ResetPasswordForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qEmail = params.get('email');
    if (qEmail) setEmail(qEmail);
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi password tidak cocok');
      return;
    }
    setLoading(true);
    try {
      await resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      });
      setSuccess('Password berhasil direset. Mengalihkan ke login...');
      setTimeout(() => {
        window.location.href = '/login';
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'Reset password gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="auth-sub">Masukkan kode reset dan password baru</p>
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
      <div className="field">
        <label htmlFor="code">Kode Reset (6 karakter)</label>
        <input
          id="code"
          type="text"
          required
          minLength={6}
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="newPassword">Password Baru</label>
        <input
          id="newPassword"
          type="password"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="confirmPassword">Konfirmasi Password Baru</label>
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
        {loading ? 'Menyimpan...' : 'Reset Password'}
      </button>
      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
      </div>
    </form>
  );
}
