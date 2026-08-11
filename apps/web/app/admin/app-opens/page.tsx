'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navigation } from '@/components/Navigation';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { localCalendarDateKey } from '@/lib/firebase/types';

type DailyAppOpenRow = {
  id: string;
  date: string;
  identityType: string;
  openCount: number;
  email: string | null;
  displayName: string | null;
  ipAddress: string | null;
  uid: string | null;
  platform: string | null;
};

function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return localCalendarDateKey(dt);
}

export default function AdminAppOpensPage() {
  const { t } = useI18n();
  const { user, isAdmin, loading, getIdToken } = useAuth();
  const router = useRouter();
  const today = useMemo(() => localCalendarDateKey(), []);
  const [from, setFrom] = useState(() => shiftDateKey(today, -6));
  const [to, setTo] = useState(today);
  const [opens, setOpens] = useState<DailyAppOpenRow[]>([]);
  const [totalOpens, setTotalOpens] = useState(0);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/login');
      return;
    }
    if (!isAdmin) {
      router.replace('/dashboard');
    }
  }, [loading, user, isAdmin, router]);

  const loadOpens = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Unauthorized');
      const qs = new URLSearchParams({ from, to });
      const res = await fetch(`/api/admin/app-opens?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load');
      setOpens(Array.isArray(data.opens) ? data.opens : []);
      setTotalOpens(typeof data.totalOpens === 'number' ? data.totalOpens : 0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.appOpensLoadError'));
      setOpens([]);
      setTotalOpens(0);
    } finally {
      setFetching(false);
    }
  }, [from, to, getIdToken, t]);

  useEffect(() => {
    if (!loading && isAdmin) {
      void loadOpens();
    }
  }, [loading, isAdmin, loadOpens]);

  const identityLabel = (row: DailyAppOpenRow) => {
    if (row.identityType === 'user') {
      const name = row.displayName?.trim();
      const email = row.email?.trim();
      if (name && email) return `${name} · ${email}`;
      return name || email || row.uid || '—';
    }
    return row.ipAddress || '—';
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navigation />
        <div className="max-w-6xl mx-auto px-4 py-16 text-sm text-slate-500">
          {t('common.loading')}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navigation />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <p className="text-sm text-sky-700 dark:text-sky-400 mb-1">
              <Link href="/admin/users" className="hover:underline">
                {t('nav.users')}
              </Link>
              <span className="mx-2 text-slate-400">/</span>
              <span>{t('admin.appOpensTitle')}</span>
            </p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t('admin.appOpensTitle')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t('admin.appOpensSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadOpens()}
            disabled={fetching}
            className="inline-flex items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {t('admin.refresh')}
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
          <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
            {t('admin.appOpensFrom')}
            <input
              type="date"
              value={from}
              max={to}
              onChange={e => setFrom(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
            {t('admin.appOpensTo')}
            <input
              type="date"
              value={to}
              min={from}
              max={today}
              onChange={e => setTo(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100"
            />
          </label>
          <button
            type="button"
            onClick={() => void loadOpens()}
            disabled={fetching}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
          >
            {t('admin.appOpensApply')}
          </button>
          <p className="sm:ml-auto text-sm text-slate-500 dark:text-slate-400">
            {t('admin.appOpensTotal')}:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {totalOpens}
            </span>
          </p>
        </div>

        {error ? (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-left text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">{t('admin.appOpensIdentity')}</th>
                <th className="px-4 py-3 font-medium">{t('admin.appOpensType')}</th>
                <th className="px-4 py-3 font-medium">{t('admin.appOpensDate')}</th>
                <th className="px-4 py-3 font-medium text-right">
                  {t('admin.appOpensCount')}
                </th>
                <th className="px-4 py-3 font-medium">{t('admin.appOpensPlatform')}</th>
              </tr>
            </thead>
            <tbody>
              {fetching ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : opens.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    {t('admin.appOpensEmpty')}
                  </td>
                </tr>
              ) : (
                opens.map(row => (
                  <tr
                    key={row.id}
                    className="border-t border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <td className="px-4 py-3 font-medium">{identityLabel(row)}</td>
                    <td className="px-4 py-3">
                      {row.identityType === 'user'
                        ? t('admin.appOpensUser')
                        : t('admin.appOpensGuest')}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.date}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {row.openCount}
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-500 dark:text-slate-400">
                      {row.platform || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
