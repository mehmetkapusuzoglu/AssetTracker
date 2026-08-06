'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Navigation } from '@/components/Navigation';
import { useAuth } from '@/lib/auth';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { MEMBERSHIP_PLAN_LIST, type MembershipPlanId } from '@/lib/membership';

function parsePlanId(raw: string | null): MembershipPlanId {
  if (raw === 'essentials' || raw === 'premium' || raw === 'standard') return raw;
  return 'standard';
}

function RegisterForm() {
  const { t } = useI18n();
  const toast = useToast();
  const { signUp, user, loading: authLoading, configured } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const planFromQuery = parsePlanId(searchParams.get('plan'));
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [planId, setPlanId] = useState<MembershipPlanId>(planFromQuery);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setPlanId(planFromQuery);
  }, [planFromQuery]);

  useEffect(() => {
    if (!authLoading && user) router.replace('/dashboard');
  }, [authLoading, user, router]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(t('auth.passwordMin'));
      return;
    }
    setSubmitting(true);
    try {
      await signUp(email, password, displayName, planId);
      toast.show(t('auth.registerSuccess') || t('auth.loginSuccess'), 'success');
      router.push('/dashboard');
    } catch (err: unknown) {
      const message = getAuthErrorMessage(err, t, 'auth.errorRegister');
      setError(message);
      toast.show(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="asset-modal rounded-2xl p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400 mb-1">
        Asset Tracker
      </p>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mb-2">
        {t('auth.registerTitle')}
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
        {t('auth.registerHint')}
      </p>
      {!configured && (
        <div className="mb-5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/30 p-3 text-sm text-amber-900 dark:text-amber-100">
          Firebase apiKey eksik. Yerelde <code className="text-xs">apps/web/.env.local</code> doldurun.
          Vercel’de <code className="text-xs">NEXT_PUBLIC_FIREBASE_*</code> değişkenlerini ekleyip{' '}
          <strong>Redeploy</strong> yapın. Bkz. <code className="text-xs">FIREBASE_SETUP.md</code>
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('auth.displayName')}
          </label>
          <input
            type="text"
            required
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="form-control"
          />
        </div>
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="form-control"
            minLength={6}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t('auth.membershipPlan')}
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
            {t('auth.membershipPlanHint')}
          </p>
          <div className="space-y-2">
            {MEMBERSHIP_PLAN_LIST.map((plan) => (
              <label
                key={plan.id}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 cursor-pointer transition-colors ${
                  planId === plan.id
                    ? 'border-sky-400 bg-sky-50 dark:border-sky-500 dark:bg-sky-950/40'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <input
                  type="radio"
                  name="membershipPlan"
                  value={plan.id}
                  checked={planId === plan.id}
                  onChange={() => setPlanId(plan.id)}
                  className="accent-sky-600"
                />
                <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">
                  {t(`plans.${plan.id}.name`)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ${plan.priceUsdMonth % 1 === 0 ? plan.priceUsdMonth.toFixed(0) : plan.priceUsdMonth.toFixed(1)}
                  {t('plans.perMonth')}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs">
            <Link href="/plans" className="text-sky-600 dark:text-sky-400 hover:underline">
              {t('nav.plans')}
            </Link>
          </p>
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full px-4 py-2.5 rounded-xl text-white font-medium disabled:opacity-60"
          style={{
            background: 'linear-gradient(135deg, #0284c7, #0ea5e9 60%, #f59e0b)',
          }}
        >
          {submitting ? t('common.loading') : t('auth.register')}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
        {t('auth.hasAccount')}{' '}
        <Link href="/login" className="text-sky-600 dark:text-sky-400 font-medium hover:underline">
          {t('auth.login')}
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="max-w-md mx-auto px-4 py-12">
        <Suspense
          fallback={
            <div className="asset-modal rounded-2xl p-6 text-sm text-slate-500">
              {t('common.loading')}
            </div>
          }
        >
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}
