import { useEffect, useState } from 'react';
import { getProfile, logout } from '../../lib/auth';

export default function AuthGuard() {
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    getProfile()
      .then((res: any) => {
        const name = res?.data?.fullName || res?.data?.email || res?.email || 'User';
        setUser(name);
      })
      .catch(() => {
        window.location.href = '/login';
      });
  }, []);

  if (!user) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '1rem',
        right: '1rem',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        background: '#121826',
        border: '1px solid #1f2937',
        padding: '0.45rem 0.75rem',
        borderRadius: '999px',
        fontSize: '0.8rem',
        color: '#f3f4f6',
      }}
    >
      <span>{user}</span>
      <button
        type="button"
        onClick={() =>
          logout().finally(() => {
            sessionStorage.removeItem('funnellens.api.session');
            sessionStorage.removeItem('fl.account');
            window.location.href = '/login';
          })
        }
        style={{
          background: '#ef4444',
          color: '#fff',
          border: 0,
          borderRadius: '999px',
          padding: '0.2rem 0.6rem',
          cursor: 'pointer',
          fontSize: '0.75rem',
        }}
      >
        Logout
      </button>
    </div>
  );
}
