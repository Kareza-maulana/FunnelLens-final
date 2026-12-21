import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { register } from '../../lib/auth';
import { queryClient } from '../../lib/query-client';

export default function RegisterForm() {
  const [formError, setFormError] = useState('');

  const mutation = useMutation(
    {
      mutationFn: (payload: {
        fullName: string;
        email: string;
        password: string;
        confirmPassword: string;
        tenant: { name: string; address: string | null };
      }) => register(payload),
      onSuccess: (_data, variables) => {
        window.location.href = `/verify-email?email=${encodeURIComponent(variables.email)}`;
      },
    },
    queryClient
  );

  const form = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      tenantName: '',
      tenantAddress: '',
      password: '',
      confirmPassword: '',
    },
    onSubmit: async ({ value }) => {
      setFormError('');
      if (value.password !== value.confirmPassword) {
        setFormError('Konfirmasi password tidak cocok');
        return;
      }
      await mutation
        .mutateAsync({
          fullName: value.fullName.trim(),
          email: value.email.trim(),
          password: value.password,
          confirmPassword: value.confirmPassword,
          tenant: {
            name: value.tenantName.trim(),
            address: value.tenantAddress.trim() || null,
          },
        })
        .catch(() => {});
    },
  });

  const errorMessage =
    formError ||
    (mutation.isError
      ? mutation.error instanceof Error
        ? mutation.error.message
        : 'Registrasi gagal'
      : '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
    >
      <p className="auth-sub">Buat akun &amp; workspace baru</p>
      {errorMessage && (
        <div className="msg-error" role="alert">
          {errorMessage}
        </div>
      )}

      <form.Field name="fullName">
        {(field) => (
          <div className="field">
            <label htmlFor="fullName">Nama Lengkap</label>
            <input
              id="fullName"
              name={field.name}
              type="text"
              required
              maxLength={150}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="email">
        {(field) => (
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name={field.name}
              type="email"
              required
              maxLength={150}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="tenantName">
        {(field) => (
          <div className="field">
            <label htmlFor="tenantName">Nama Bisnis / Tenant</label>
            <input
              id="tenantName"
              name={field.name}
              type="text"
              required
              maxLength={200}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="tenantAddress">
        {(field) => (
          <div className="field">
            <label htmlFor="tenantAddress">Alamat Bisnis (opsional)</label>
            <input
              id="tenantAddress"
              name={field.name}
              type="text"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="password">
        {(field) => (
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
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
            <label htmlFor="confirmPassword">Konfirmasi Password</label>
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
            {isSubmitting || mutation.isPending ? 'Mendaftar...' : 'Daftar'}
          </button>
        )}
      </form.Subscribe>

      <div className="auth-links">
        <a href="/login">Sudah punya akun? Masuk</a>
      </div>
    </form>
  );
}
