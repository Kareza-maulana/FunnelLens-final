import { useEffect, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { resetPassword } from '../../lib/auth';
import { queryClient } from '../../lib/query-client';

export default function ResetPasswordForm() {
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const mutation = useMutation(
    {
      mutationFn: (payload: {
        email: string;
        code: string;
        newPassword: string;
        confirmPassword: string;
      }) => resetPassword(payload),
      onSuccess: () => {
        setSuccess('Password berhasil direset. Mengalihkan ke login...');
        setTimeout(() => {
          window.location.href = '/login';
        }, 1200);
      },
    },
    queryClient
  );

  const form = useForm({
    defaultValues: { email: '', code: '', newPassword: '', confirmPassword: '' },
    onSubmit: async ({ value }) => {
      setFormError('');
      setSuccess('');
      if (value.newPassword !== value.confirmPassword) {
        setFormError('Konfirmasi password tidak cocok');
        return;
      }
      await mutation
        .mutateAsync({
          email: value.email.trim(),
          code: value.code.trim(),
          newPassword: value.newPassword,
          confirmPassword: value.confirmPassword,
        })
        .catch(() => {});
    },
  });

  useEffect(() => {
    const qEmail = new URLSearchParams(window.location.search).get('email');
    if (qEmail) form.setFieldValue('email', qEmail);
  }, [form]);

  const errorMessage =
    formError ||
    (mutation.isError
      ? mutation.error instanceof Error
        ? mutation.error.message
        : 'Reset password gagal'
      : '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <p className="auth-sub">Masukkan kode reset dan password baru</p>
      {errorMessage && (
        <div className="msg-error" role="alert">
          {errorMessage}
        </div>
      )}
      {success && <div className="msg-success">{success}</div>}

      <form.Field name="email">
        {(field) => (
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name={field.name}
              type="email"
              required
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="code">
        {(field) => (
          <div className="field">
            <label htmlFor="code">Kode Reset (6 karakter)</label>
            <input
              id="code"
              name={field.name}
              type="text"
              required
              minLength={6}
              maxLength={6}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="newPassword">
        {(field) => (
          <div className="field">
            <label htmlFor="newPassword">Password Baru</label>
            <input
              id="newPassword"
              name={field.name}
              type="password"
              required
              minLength={6}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="confirmPassword">
        {(field) => (
          <div className="field">
            <label htmlFor="confirmPassword">Konfirmasi Password Baru</label>
            <input
              id="confirmPassword"
              name={field.name}
              type="password"
              required
              minLength={6}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <button className="btn" type="submit" disabled={isSubmitting || mutation.isPending}>
            {isSubmitting || mutation.isPending ? 'Menyimpan...' : 'Reset Password'}
          </button>
        )}
      </form.Subscribe>

      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
      </div>
    </form>
  );
}
