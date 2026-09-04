import {apiClient} from './client';
import type {Asset, UserProfile, UserRole} from '@/types';

export async function loadProfileViaApi(
  token: string,
): Promise<{profile: UserProfile; exists: boolean} | null> {
  try {
    const data = await apiClient.get<{
      profile?: UserProfile;
      exists?: boolean;
    }>('/api/auth/profile', {
      headers: {Authorization: `Bearer ${token}`},
    });
    if (!data?.profile) return null;
    return {profile: data.profile, exists: data.exists !== false};
  } catch {
    return null;
  }
}

export async function upsertProfileViaApi(
  token: string,
  body: {
    displayName?: string;
    role?: UserRole;
    lastPriceRefreshAt?: string;
    priceRefreshCount?: number;
    valuationReminder?: {
      enabled: boolean;
      hour: number;
      minute: number;
      frequency: 'daily' | 'weekly';
      weekday: number;
      timezone?: string;
    };
    clearPendingValuationNotification?: boolean;
  },
): Promise<UserProfile | null> {
  try {
    const data = await apiClient.post<{profile?: UserProfile}>(
      '/api/auth/profile',
      body,
      {headers: {Authorization: `Bearer ${token}`}},
    );
    return data.profile || null;
  } catch {
    return null;
  }
}

export async function syncPortfolioFromCloud(
  token: string,
): Promise<Asset[] | null> {
  try {
    const data = await apiClient.get<{assets?: Asset[]}>(
      '/api/portfolio/sync',
      {headers: {Authorization: `Bearer ${token}`}},
    );
    return Array.isArray(data.assets) ? data.assets : null;
  } catch {
    return null;
  }
}

export async function syncPortfolioToCloud(
  token: string,
  assets: Asset[],
): Promise<boolean> {
  try {
    await apiClient.post(
      '/api/portfolio/sync',
      {assets},
      {headers: {Authorization: `Bearer ${token}`}},
    );
    return true;
  } catch {
    return false;
  }
}

export async function requestPlanChange(body: {
  fromPlan: string;
  toPlan: string;
}): Promise<boolean> {
  try {
    await apiClient.post('/api/membership/change-request', body);
    return true;
  } catch {
    return false;
  }
}

/** Deletes Auth user + Firestore profile + cloud portfolio via Admin API. */
export async function deleteAccountViaApi(token: string): Promise<boolean> {
  try {
    await apiClient.delete('/api/auth/account', {
      headers: {Authorization: `Bearer ${token}`},
    });
    return true;
  } catch {
    return false;
  }
}
