'use client';

import { localCalendarDateKey } from '@/lib/firebase/types';

let recordedThisLaunch = false;

/** Fire-and-forget once per browser tab/session boot (not per route change). */
export async function recordAppOpenOnce(options?: {
  getIdToken?: () => Promise<string | null>;
}): Promise<void> {
  if (typeof window === 'undefined') return;
  if (recordedThisLaunch) return;
  recordedThisLaunch = true;

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = options?.getIdToken ? await options.getIdToken() : null;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    await fetch('/api/analytics/app-open', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        date: localCalendarDateKey(),
        platform: 'web',
      }),
      keepalive: true,
    });
  } catch (error) {
    console.warn('[analytics] app-open failed', error);
  }
}
