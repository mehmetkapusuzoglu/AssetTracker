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
