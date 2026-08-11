'use client';

import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { recordAppOpenOnce } from '@/lib/analytics';

/**
 * Records one daily app-open after auth bootstrap finishes.
 * Guest and signed-in users are both tracked; SPA navigations are not.
 */
export function AppOpenTracker() {
  const { loading, getIdToken } = useAuth();

  useEffect(() => {
    if (loading) return;
    void recordAppOpenOnce({ getIdToken });
  }, [loading, getIdToken]);

  return null;
}
