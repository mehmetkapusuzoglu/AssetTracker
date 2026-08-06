'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navigation } from '@/components/Navigation';
import { useAuth } from '@/lib/auth';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';

export default function LoginPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { signIn, user, profile, isAdmin, loading: authLoading, configured } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authLoading || !user || !profile) return;
    router.replace(isAdmin ? '/admin/users' : '/dashboard');
  }, [authLoading, user, profile, isAdmin, router]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email, password);
      toast.show(t('auth.loginSuccess'), 'success');
    } catch (err: unknown) {
      const message = getAuthErrorMessage(err, t, 'auth.errorLogin');
      setError(message);
      toast.show(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="asset-modal rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400 mb-1">
            Asset Tracker
          </p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mb-6">
            {t('auth.loginTitle')}
          </h1>
          {!configured && (
            <div className="mb-5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/30 p-3 text-sm text-amber-900 dark:text-amber-100">
              Firebase apiKey eksik. Yerelde <code className="text-xs">apps/web/.env.local</code> doldurup
              sunucuyu yeniden başlatın. Vercel’de{' '}
              <code className="text-xs">NEXT_PUBLIC_FIREBASE_*</code> Environment Variables ekleyip{' '}
              <strong>Redeploy</strong> yapın (Production + Preview). Adımlar:{' '}
              <code className="text-xs">FIREBASE_SETUP.md</code> / <code className="text-xs">VERCEL_DEPLOYMENT.md</code>
            </div>
          )}
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('auth.email')}
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-control"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t('auth.password')}
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-control"
              />
            </div>
            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 rounded-xl text-white font-medium disabled:opacity-60"
              style={{
                background: 'linear-gradient(135deg, #0284c7, #0ea5e9 60%, #f59e0b)',
              }}
            >
              {submitting ? t('common.loading') : t('auth.login')}
            </button>
          </form>
          <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
            {t('auth.noAccount')}{' '}
            <Link href="/register" className="text-sky-600 dark:text-sky-400 font-medium hover:underline">
              {t('auth.register')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
