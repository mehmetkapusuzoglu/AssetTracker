import {apiClient} from './client';
import type {UserProfile, UserRole, UserStatus} from '@/types';

export type AdminUserPatchResult = {
  ok: true;
  uid: string;
  status: string;
  role: string;
  approvalEmailSent: boolean | null;
  approvalEmailError: string | null;
  rejectionEmailSent: boolean | null;
  rejectionEmailError: string | null;
};

export async function fetchAdminUsers(): Promise<UserProfile[]> {
  const data = await apiClient.get<{users?: UserProfile[]}>('/api/admin/users');
  return data.users || [];
}

export async function patchAdminUser(
  uid: string,
  body: {status?: UserStatus; role?: Exclude<UserRole, 'admin'>},
): Promise<AdminUserPatchResult> {
  return apiClient.patch<AdminUserPatchResult>(`/api/admin/users/${uid}`, body);
}

export type DailyAppOpenRow = {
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

export async function fetchAdminAppOpens(params: {
  from: string;
  to: string;
}): Promise<{opens: DailyAppOpenRow[]; totalOpens: number}> {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
  });
  const data = await apiClient.get<{
    opens?: DailyAppOpenRow[];
    totalOpens?: number;
  }>(`/api/admin/app-opens?${qs.toString()}`);
  return {
    opens: Array.isArray(data.opens) ? data.opens : [],
    totalOpens: typeof data.totalOpens === 'number' ? data.totalOpens : 0,
  };
}
