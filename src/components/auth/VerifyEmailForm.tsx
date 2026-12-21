import { useEffect, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { resendVerification, verifyEmail } from '../../lib/auth';
import { queryClient } from '../../lib/query-client';

export default function VerifyEmailForm() {
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  const verifyMutation = useMutation(
    {
      mutationFn: ({ email, code }: { email: string; code: string }) =>
        verifyEmail(email.trim(), code.trim()),
      onSuccess: () => {
        setSuccess('Email terverifikasi. Mengalihkan ke halaman login...');
        setTimeout(() => {
          window.location.href = '/login';
        }, 1200);
      },
    },
    queryClient
  );

  const resendMutation = useMutation(
    {
      mutationFn: (email: string) => resendVerification(email.trim()),
      onSuccess: () => {
        setSuccess('Kode verifikasi dikirim ulang ke email Anda.');
      },
    },
    queryClient
  );

  const form = useForm({
    defaultValues: { email: '', code: '' },
    onSubmit: async ({ value }) => {
      setFormError('');
      setSuccess('');
      await verifyMutation.mutateAsync(value).catch(() => {});
    },
  });

  useEffect(() => {
    const qEmail = new URLSearchParams(window.location.search).get('email');
    if (qEmail) form.setFieldValue('email', qEmail);
  }, [form]);

  const errorMessage =
    formError ||
    (verifyMutation.isError
      ? verifyMutation.error instanceof Error
        ? verifyMutation.error.message
        : 'Verifikasi gagal'
      : resendMutation.isError
        ? resendMutation.error instanceof Error
          ? resendMutation.error.message
          : 'Gagal mengirim ulang kode'
        : '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <p className="auth-sub">Masukkan kode 6 digit dari email Anda</p>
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
            <label htmlFor="code">Kode Verifikasi (6 karakter)</label>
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
              placeholder="123456"
            />
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <button
            className="btn"
            type="submit"
            disabled={isSubmitting || verifyMutation.isPending}
          >
            {isSubmitting || verifyMutation.isPending ? 'Memverifikasi...' : 'Verifikasi Email'}
          </button>
        )}
      </form.Subscribe>

      <button
        className="btn btn-secondary"
        type="button"
        onClick={() => {
          setFormError('');
          setSuccess('');
          const email = form.getFieldValue('email').trim();
          if (!email) {
            setFormError('Masukkan email terlebih dahulu');
            return;
          }
          resendMutation.mutate(email);
        }}
        disabled={resendMutation.isPending}
      >
        {resendMutation.isPending ? 'Mengirim...' : 'Kirim Ulang Kode'}
      </button>

      <div className="auth-links">
        <a href="/login">Kembali ke Login</a>
      </div>
    </form>
  );
}
