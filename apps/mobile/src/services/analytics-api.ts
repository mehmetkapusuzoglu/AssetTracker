import {apiClient} from './client';
import {localCalendarDateKey} from '@/types';

let recordedThisLaunch = false;

/** Fire-and-forget once per process boot (not per screen navigate). */
export async function recordAppOpenOnce(): Promise<void> {
  if (recordedThisLaunch) return;
  recordedThisLaunch = true;

  try {
    await apiClient.post('/api/analytics/app-open', {
      date: localCalendarDateKey(),
      platform: 'mobile',
    });
  } catch (error) {
    console.warn('[analytics] app-open failed', error);
  }
}
