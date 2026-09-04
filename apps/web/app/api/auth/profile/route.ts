import { NextRequest, NextResponse } from 'next/server';
import { getAdminAuth, getAdminDb, USERS_COLLECTION } from '@/lib/firebase/admin';
import type { UserProfile, UserRole, UserStatus, ValuationReminderProfile } from '@/lib/firebase/types';
import { isMemberRole, normalizeMemberRole } from '@/lib/membership';
import { getMembershipNotifyTo, isSmtpConfigured, sendMail } from '@/lib/mail';
import { buildNewRegistrationAdminEmail } from '@/lib/mail-templates';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function toIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function serializeReminder(
  raw: unknown,
): ValuationReminderProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return {
    enabled: Boolean(r.enabled),
    hour: Number.isFinite(Number(r.hour)) ? Math.min(23, Math.max(0, Number(r.hour))) : 10,
    minute: Number.isFinite(Number(r.minute))
      ? Math.min(59, Math.max(0, Number(r.minute)))
      : 0,
    frequency: r.frequency === 'weekly' ? 'weekly' : 'daily',
    weekday: Number.isFinite(Number(r.weekday))
      ? Math.min(6, Math.max(0, Number(r.weekday)))
      : 1,
    timezone: typeof r.timezone === 'string' ? r.timezone : undefined,
  };
}

function serialize(uid: string, data: Record<string, unknown>): UserProfile {
  const count = data.priceRefreshCount;
  const pending = data.pendingValuationNotification;
  return {
    uid,
    email: String(data.email || ''),
    displayName: String(data.displayName || ''),
    role: (data.role as UserRole) || 'user',
    status: (data.status as UserStatus) || 'pending',
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
    lastPriceRefreshAt: toIso(data.lastPriceRefreshAt) || null,
    priceRefreshCount:
      typeof count === 'number' && Number.isFinite(count)
        ? count
        : count == null
          ? null
          : Number(count) || null,
    valuationReminder: serializeReminder(data.valuationReminder),
    lastValuationTotalTRY:
      typeof data.lastValuationTotalTRY === 'number' &&
      Number.isFinite(data.lastValuationTotalTRY)
        ? data.lastValuationTotalTRY
        : null,
    lastValuationAt: toIso(data.lastValuationAt) || null,
    pendingValuationNotification:
      pending && typeof pending === 'object'
        ? {
            title: String((pending as Record<string, unknown>).title || ''),
            body: String((pending as Record<string, unknown>).body || ''),
            createdAt: toIso((pending as Record<string, unknown>).createdAt),
            currentValue:
              typeof (pending as Record<string, unknown>).currentValue === 'number'
                ? ((pending as Record<string, unknown>).currentValue as number)
                : undefined,
            change:
              typeof (pending as Record<string, unknown>).change === 'number'
                ? ((pending as Record<string, unknown>).change as number)
                : undefined,
          }
        : null,
  };
}

export async function GET(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const db = getAdminDb();
    const ref = db.collection(USERS_COLLECTION).doc(decoded.uid);
    const snap = await ref.get();

    if (!snap.exists) {
      const isAdminClaim = decoded.admin === true;
      const profile: UserProfile = {
        uid: decoded.uid,
        email: decoded.email || '',
        displayName: (decoded.name as string) || '',
        role: isAdminClaim ? 'admin' : 'user',
        status: isAdminClaim ? 'approved' : 'pending',
        lastPriceRefreshAt: null,
        priceRefreshCount: null,
      };
      return NextResponse.json({ profile, exists: false });
    }

    return NextResponse.json({
      profile: serialize(decoded.uid, snap.data() as Record<string, unknown>),
      exists: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load profile';
    console.error('GET /api/auth/profile', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Creates/updates the Firestore users/{uid} doc via Admin SDK (bypasses client rules). */
export async function POST(req: NextRequest) {
  try {
    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const body = await req.json().catch(() => ({}));
    const displayName =
      typeof body?.displayName === 'string' ? body.displayName.trim() : '';
    const lastPriceRefreshAt =
      typeof body?.lastPriceRefreshAt === 'string' ? body.lastPriceRefreshAt : undefined;
    const priceRefreshCount =
      typeof body?.priceRefreshCount === 'number' && Number.isFinite(body.priceRefreshCount)
        ? body.priceRefreshCount
        : undefined;
    const valuationReminderRaw =
      body?.valuationReminder && typeof body.valuationReminder === 'object'
        ? serializeReminder(body.valuationReminder)
        : undefined;
    const clearPendingNotification = body?.clearPendingValuationNotification === true;
    const requestedRole =
      typeof body?.role === 'string' && isMemberRole(body.role)
        ? normalizeMemberRole(body.role)
        : null;

    const db = getAdminDb();
    const ref = db.collection(USERS_COLLECTION).doc(decoded.uid);
    const snap = await ref.get();
    const isAdminClaim = decoded.admin === true;
    const now = new Date().toISOString();

    if (!snap.exists) {
      const profileData = {
        email: decoded.email || '',
        displayName: displayName || (decoded.name as string) || '',
        role: isAdminClaim ? 'admin' : requestedRole || 'user',
        status: isAdminClaim ? 'approved' : 'pending',
        lastPriceRefreshAt: lastPriceRefreshAt || null,
        priceRefreshCount: priceRefreshCount ?? null,
        ...(valuationReminderRaw ? {valuationReminder: valuationReminderRaw} : {}),
        createdAt: now,
        updatedAt: now,
      };
      await ref.set(profileData);

      // Notify admin inbox about new pending registrations (never block signup)
      if (!isAdminClaim && isSmtpConfigured()) {
        try {
          const mail = buildNewRegistrationAdminEmail({
            uid: decoded.uid,
            displayName: String(profileData.displayName || ''),
            email: String(profileData.email || ''),
            role: String(profileData.role),
            status: String(profileData.status),
            createdAt: now,
          });
          await sendMail({
            to: getMembershipNotifyTo(),
            subject: mail.subject,
            text: mail.text,
            html: mail.html,
            replyTo: String(profileData.email || '') || undefined,
          });
        } catch (mailError) {
          console.error('New registration admin email failed', decoded.uid, mailError);
        }
      }

      return NextResponse.json({
        profile: serialize(decoded.uid, profileData as Record<string, unknown>),
        created: true,
        exists: true,
      });
    }

    const existing = snap.data() as Record<string, unknown>;
    const nextDisplay =
      displayName || String(existing.displayName || '') || (decoded.name as string) || '';
    const patch: Record<string, unknown> = {
      displayName: nextDisplay,
      email: decoded.email || existing.email || '',
      updatedAt: now,
    };
    // Allow membership plan role to be applied while still pending (signup race / correction)
    if (
      !isAdminClaim &&
      requestedRole &&
      String(existing.status || '') === 'pending' &&
      String(existing.role || '') !== 'admin'
    ) {
      patch.role = requestedRole;
    }
    if (lastPriceRefreshAt !== undefined) {
      patch.lastPriceRefreshAt = lastPriceRefreshAt;
    }
    if (priceRefreshCount !== undefined) {
      patch.priceRefreshCount = priceRefreshCount;
    }
    if (valuationReminderRaw) {
      patch.valuationReminder = valuationReminderRaw;
    }
    if (clearPendingNotification) {
      patch.pendingValuationNotification = null;
    }
    await ref.set(patch, { merge: true });
    const updated = (await ref.get()).data() as Record<string, unknown>;
    return NextResponse.json({
      profile: serialize(decoded.uid, updated),
      created: false,
      exists: true,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save profile';
    console.error('POST /api/auth/profile', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
