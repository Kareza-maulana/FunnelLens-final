import { useEffect, useState, type FormEvent } from 'react';
import { resendVerification, verifyEmail } from '../../lib/auth';

export default function VerifyEmailForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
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
    setLoading(true);
    try {
      await verifyEmail(email.trim(), code.trim());
      setSuccess('Email terverifikasi. Mengalihkan ke halaman login...');
      setTimeout(() => {
        window.location.href = '/login';
      }, 1200);
    } catch (err: any) {
      setError(err?.message || 'Verifikasi gagal');
    } finally {
      setLoading(false);
    }
  }

  async function onResend() {
    if (!email.trim()) {
      setError('Masukkan email terlebih dahulu');
      return;
    }
    setError('');
    setSuccess('');
    setResending(true);
    try {
      await resendVerification(email.trim());
      setSuccess('Kode verifikasi dikirim ulang ke email Anda.');
    } catch (err: any) {
      setError(err?.message || 'Gagal mengirim ulang kode');
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <p className="auth-sub">Masukkan kode 6 digit dari email Anda</p>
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
        <label htmlFor="code">Kode Verifikasi (6 karakter)</label>
        <input
          id="code"
          type="text"
          required
          minLength={6}
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123456"
        />
      </div>
      <button className="btn" type="submit" disabled={loading}>
        {loading ? 'Memverifikasi...' : 'Verifikasi Email'}
      </button>
      <button
        className="btn btn-secondary"
        type="button"
        onClick={onResend}
        disabled={resending}
      >
        {resending ? 'Mengirim...' : 'Kirim Ulang Kode'}
      </button>
      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
      </div>
    </form>
  );
}
