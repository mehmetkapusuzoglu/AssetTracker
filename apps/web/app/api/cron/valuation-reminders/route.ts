import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb, USERS_COLLECTION } from '@/lib/firebase/admin';
import { runScheduledValuationForUser } from '@/lib/scheduled-valuation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 300;

type ReminderPrefs = {
  enabled?: boolean;
  hour?: number;
  minute?: number;
  frequency?: 'daily' | 'weekly';
  weekday?: number;
  timezone?: string;
};

function hourInTimeZone(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hour = parts.find((p) => p.type === 'hour')?.value;
    return hour != null ? Number(hour) : date.getUTCHours();
  } catch {
    return date.getUTCHours();
  }
}

function weekdayInTimeZone(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
    }).formatToParts(date);
    const wd = parts.find((p) => p.type === 'weekday')?.value;
    const map: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    return wd && wd in map ? map[wd]! : date.getUTCDay();
  } catch {
    return date.getUTCDay();
  }
}

/**
 * GET /api/cron/valuation-reminders
 * Hourly cron: for users with valuationReminder.enabled whose local hour matches,
 * run cloud valuation and store pendingNotification on the profile (mobile shows it
 * on next open / local alarm). Protect with CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET || '';
  const auth = req.headers.get('authorization') || '';
  const vercelCron = req.headers.get('x-vercel-cron');
  const ok =
    (secret && auth === `Bearer ${secret}`) ||
    (vercelCron === '1' && !secret) ||
    (secret && req.nextUrl.searchParams.get('secret') === secret);

  if (!ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = new Date();
  const db = getAdminDb();
  const snap = await db
    .collection(USERS_COLLECTION)
    .where('valuationReminder.enabled', '==', true)
    .get()
    .catch(async () => {
      // Fallback if composite index missing: scan recent updated users is too broad;
      // scan all users with reminder field via collection group is not available.
      // Full collection scan capped.
      return db.collection(USERS_COLLECTION).limit(500).get();
    });

  const results: Array<{ uid: string; status: string }> = [];
  let processed = 0;

  for (const doc of snap.docs) {
    const data = doc.data() as Record<string, unknown>;
    const reminder = (data.valuationReminder || {}) as ReminderPrefs;
    if (!reminder.enabled) continue;

    const tz =
      typeof reminder.timezone === 'string' && reminder.timezone
        ? reminder.timezone
        : 'Europe/Istanbul';
    const hour = Number(reminder.hour);
    if (!Number.isFinite(hour)) continue;
    if (hourInTimeZone(now, tz) !== hour) continue;

    if (reminder.frequency === 'weekly') {
      const weekday = Number(reminder.weekday);
      if (Number.isFinite(weekday) && weekdayInTimeZone(now, tz) !== weekday) {
        continue;
      }
    }

    processed += 1;
    const locale = data.language === 'en' ? 'en' : 'tr';
    const result = await runScheduledValuationForUser(doc.id, {
      locale: locale as 'tr' | 'en',
    });

    if (result.ok) {
      await doc.ref.set(
        {
          pendingValuationNotification: {
            title: result.title,
            body: result.body,
            createdAt: new Date().toISOString(),
            currentValue: result.currentValue,
            change: result.change,
          },
        },
        { merge: true },
      );
      results.push({ uid: doc.id, status: 'valued' });
    } else {
      results.push({ uid: doc.id, status: result.code });
    }
  }

  return NextResponse.json({
    ok: true,
    checked: snap.size,
    processed,
    results,
  });
}
