'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import { MEMBERSHIP_PLAN_LIST, planIdFromRole, type MembershipPlanId } from '@/lib/membership';

export default function PlansPage() {
  const { t } = useI18n();
  const toast = useToast();
  const { profile, isAdmin, user, getIdToken } = useAuth();
  const currentPlanId =
    user && !isAdmin && profile?.role ? planIdFromRole(profile.role) : null;

  const [pendingPlanId, setPendingPlanId] = useState<MembershipPlanId | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const featureKeys = (id: MembershipPlanId) => {
    const keys = [
      `plans.${id}.f1`,
      `plans.${id}.f2`,
      `plans.${id}.f3`,
    ] as const;
    if (id === 'premium') {
      return [...keys, `plans.${id}.f4` as const];
    }
    return [...keys];
  };

  const planName = (id: MembershipPlanId) => t(`plans.${id}.name`);

  const openChangeRequest = (planId: MembershipPlanId) => {
    setPendingPlanId(planId);
  };

  const closeChangeRequest = () => {
    if (submitting) return;
    setPendingPlanId(null);
  };

  const confirmChangeRequest = async () => {
    if (!pendingPlanId || !user) return;
    setSubmitting(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch('/api/membership/change-request', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requestedPlanId: pendingPlanId }),
      });
      const raw = await res.text();
      let data: { error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as { error?: string }) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        const looksLikeHtml =
          /^\s*</.test(raw || '') ||
          /<\/?html[\s>]/i.test(raw || '') ||
          /Internal Server Error/i.test(raw || '');
        const detail =
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : looksLikeHtml
              ? `${t('plans.changeError')} (HTTP ${res.status})`
              : raw?.slice(0, 180) || `${t('plans.changeError')} (HTTP ${res.status})`;
        throw new Error(detail);
      }
      toast.show(t('plans.changeSuccess'), 'success');
      setPendingPlanId(null);
    } catch (error: unknown) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : t('plans.changeError');
      toast.show(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <Navigation />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mx-auto max-w-2xl mb-10 text-center">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-50 mb-3">
            {t('plans.title')}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            {t('plans.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {MEMBERSHIP_PLAN_LIST.map((plan) => {
            const isCurrent = currentPlanId === plan.id;
            const featured = plan.id === 'essentials';
            return (
              <article
                key={plan.id}
                className={`relative rounded-2xl border p-6 flex flex-col items-center text-center ${
                  featured
                    ? 'border-sky-400 dark:border-sky-500 bg-white dark:bg-slate-800 shadow-lg shadow-sky-900/10'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80'
                }`}
              >
                {featured && (
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-sky-600 text-white">
                    {t('plans.popular')}
                  </span>
                )}
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                  {t(`plans.${plan.id}.name`)}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {t(`plans.${plan.id}.tagline`)}
                </p>
                <div className="mt-5 flex items-baseline justify-center gap-1">
                  <span className="text-3xl font-bold text-slate-900 dark:text-white">
                    ${plan.priceUsdMonth % 1 === 0 ? plan.priceUsdMonth.toFixed(0) : plan.priceUsdMonth.toFixed(1)}
                  </span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {t('plans.perMonth')}
                  </span>
                </div>
                <ul className="mt-6 space-y-3 flex-1 w-full max-w-[17rem] mx-auto">
                  {featureKeys(plan.id).map((key) => (
                    <li
                      key={key}
                      className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200 text-left"
                    >
                      <svg
                        className="w-5 h-5 shrink-0 mt-0.5 text-emerald-500 dark:text-emerald-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="min-w-0 flex-1">{t(key)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 w-full">
                  {isCurrent ? (
                    <div className="w-full h-10 inline-flex items-center justify-center rounded-xl border border-emerald-400 text-emerald-700 dark:text-emerald-300 text-sm font-medium bg-emerald-50 dark:bg-emerald-950/30">
                      {t('plans.current')}
                    </div>
                  ) : user && !isAdmin ? (
                    <button
                      type="button"
                      onClick={() => openChangeRequest(plan.id)}
                      className={`w-full h-10 inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                        featured
                          ? 'bg-sky-600 text-white hover:bg-sky-700'
                          : 'border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t('plans.requestChange')}
                    </button>
                  ) : (
                    <Link
                      href={`/register?plan=${plan.id}`}
                      className={`w-full h-10 inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                        featured
                          ? 'bg-sky-600 text-white hover:bg-sky-700'
                          : 'border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {t('plans.choose')}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-xs text-slate-500 dark:text-slate-400 mx-auto max-w-2xl text-center">
          {t('plans.footnote')}
        </p>
      </div>

      {pendingPlanId && currentPlanId && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-change-title"
          onClick={closeChangeRequest}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="plan-change-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50 text-center"
            >
              {t('plans.changeConfirmTitle')}
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 text-center">
              {t('plans.changeConfirmBody')}
            </p>
            <dl className="mt-5 space-y-2 rounded-xl bg-slate-50 dark:bg-slate-900/50 px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('plans.changeConfirmFrom')}</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {planName(currentPlanId)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">{t('plans.changeConfirmTo')}</dt>
                <dd className="font-medium text-sky-700 dark:text-sky-300">
                  {planName(pendingPlanId)}
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={closeChangeRequest}
                className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
              >
                {t('plans.changeConfirmNo')}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={confirmChangeRequest}
                className="h-10 px-4 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
              >
                {submitting ? t('common.loading') : t('plans.changeConfirmYes')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
