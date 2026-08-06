'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navigation } from '@/components/Navigation';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';
import type { UserProfile, UserRole, UserStatus } from '@/lib/firebase/types';
import { MEMBER_ROLES } from '@/lib/membership';

export default function AdminUsersPage() {
  const { t, language } = useI18n();
  const toast = useToast();
  const { user, isAdmin, loading, getIdToken } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);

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

  const loadUsers = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load users');
      setUsers(data.users || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.loadError'));
    } finally {
      setFetching(false);
    }
  }, [getIdToken, t]);

  useEffect(() => {
    if (!loading && isAdmin) {
      loadUsers();
    }
  }, [loading, isAdmin, loadUsers]);

  const setStatus = async (uid: string, status: UserStatus) => {
    setBusyUid(uid);
    setError('');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setUsers((prev) =>
        prev.map((u) => (u.uid === uid ? { ...u, status, updatedAt: new Date().toISOString() } : u))
      );
      if (status === 'approved') {
        if (data.approvalEmailSent === true) {
          toast.show(t('admin.approveEmailSent'), 'success');
        } else if (data.approvalEmailSent === false) {
          toast.show(t('admin.approveEmailFailed'), 'error');
        }
      } else if (status === 'rejected') {
        if (data.rejectionEmailSent === true) {
          toast.show(t('admin.rejectEmailSent'), 'success');
        } else if (data.rejectionEmailSent === false) {
          toast.show(t('admin.rejectEmailFailed'), 'error');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.updateError'));
    } finally {
      setBusyUid(null);
    }
  };

  const setRole = async (uid: string, role: Exclude<UserRole, 'admin'>) => {
    setBusyUid(uid);
    setError('');
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Unauthorized');
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === uid
            ? { ...u, role, updatedAt: new Date().toISOString() }
            : u
        )
      );
      toast.show(t('admin.roleUpdated'), 'success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t('admin.updateError'));
    } finally {
      setBusyUid(null);
    }
  };

  const roleLabel = (role: UserRole) => {
    if (role === 'admin') return t('admin.roleAdmin');
    if (role === 'userPremium') return t('admin.roleUserPremium');
    if (role === 'userEssentials') return t('admin.roleUserEssentials');
    return t('admin.roleUser');
  };

  const statusLabel = (status: UserStatus) => {
    if (status === 'approved') return t('auth.statusApproved');
    if (status === 'rejected') return t('auth.statusRejected');
    return t('auth.statusPending');
  };

  const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(language === 'tr' ? 'tr-TR' : 'en-US');
    } catch {
      return iso;
    }
  };

  if (loading || !isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse h-40 bg-gray-200 dark:bg-gray-700 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      <div className="max-w-[96rem] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
              {t('admin.usersTitle')}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t('admin.usersSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={loadUsers}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {t('admin.refresh')}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto assets-table-scroll nice-scroll">
            <table className="assets-table w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('auth.displayName')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('auth.email')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('admin.role')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('admin.status')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('admin.createdAt')}
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                    {t('admin.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {fetching ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      {t('common.loading')}
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      {t('admin.noUsers')}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.uid} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="text-sm text-gray-900 dark:text-gray-100 font-medium">
                        {u.displayName || '—'}
                      </td>
                      <td className="text-sm text-gray-700 dark:text-gray-300">{u.email}</td>
                      <td className="text-sm">
                        {u.role === 'admin' ? (
                          <span
                            className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200"
                          >
                            {roleLabel(u.role)}
                          </span>
                        ) : (
                          <select
                            value={
                              u.role === 'userEssentials' || u.role === 'userPremium'
                                ? u.role
                                : 'user'
                            }
                            disabled={busyUid === u.uid}
                            onChange={(e) =>
                              setRole(u.uid, e.target.value as Exclude<UserRole, 'admin'>)
                            }
                            aria-label={t('admin.changePlan')}
                            title={t('admin.changePlan')}
                            className="h-8 max-w-[10.5rem] rounded-md border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 px-2 disabled:opacity-50"
                          >
                            {MEMBER_ROLES.map((role) => (
                              <option key={role} value={role}>
                                {roleLabel(role)}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="text-sm">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${
                            u.status === 'approved'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200'
                              : u.status === 'rejected'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                          }`}
                        >
                          {statusLabel(u.status)}
                        </span>
                      </td>
                      <td className="text-sm text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="text-sm">
                        {u.role === 'admin' ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyUid === u.uid || u.status === 'approved'}
                              onClick={() => setStatus(u.uid, 'approved')}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-green-600 text-white hover:bg-green-700 disabled:opacity-40"
                            >
                              {t('admin.approve')}
                            </button>
                            <button
                              type="button"
                              disabled={busyUid === u.uid || u.status === 'rejected'}
                              onClick={() => setStatus(u.uid, 'rejected')}
                              className="px-2.5 py-1 rounded-md text-xs font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
                            >
                              {t('admin.reject')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
