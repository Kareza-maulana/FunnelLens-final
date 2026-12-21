import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { forgotPassword } from '../../lib/auth';
import { queryClient } from '../../lib/query-client';

export default function ForgotPasswordForm() {
  const [success, setSuccess] = useState('');

  const mutation = useMutation(
    {
      mutationFn: (email: string) => forgotPassword(email.trim()),
      onSuccess: (_data, email) => {
        setSuccess('Kode reset password dikirim ke email Anda.');
        setTimeout(() => {
          window.location.href = `/reset-password?email=${encodeURIComponent(email.trim())}`;
        }, 1000);
      },
    },
    queryClient
  );

  const form = useForm({
    defaultValues: { email: '' },
    onSubmit: async ({ value }) => {
      setSuccess('');
      await mutation.mutateAsync(value.email).catch(() => {});
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <p className="auth-sub">Minta kode reset password ke email Anda</p>
      {mutation.isError && (
        <div className="msg-error" role="alert">
          {mutation.error instanceof Error ? mutation.error.message : 'Gagal mengirim kode reset'}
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

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <button className="btn" type="submit" disabled={isSubmitting || mutation.isPending}>
            {isSubmitting || mutation.isPending ? 'Mengirim...' : 'Kirim Kode Reset'}
          </button>
        )}
      </form.Subscribe>

      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
        <a href="/reset-password">Sudah punya kode?</a>
      </div>
    </form>
  );
}
