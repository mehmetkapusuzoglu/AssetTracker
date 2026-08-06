import { NextRequest, NextResponse } from 'next/server';
import {
  MEMBERSHIP_PLANS,
  isMemberRole,
  planIdFromRole,
  type MembershipPlanId,
} from '@/lib/membership';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function isPlanId(value: unknown): value is MembershipPlanId {
  return value === 'standard' || value === 'essentials' || value === 'premium';
}

function planLabel(id: MembershipPlanId, locale: 'tr' | 'en'): string {
  const names = {
    standard: { tr: 'Standart', en: 'Standard' },
    essentials: { tr: 'Essentials', en: 'Essentials' },
    premium: { tr: 'Premium', en: 'Premium' },
  } as const;
  const price = MEMBERSHIP_PLANS[id].priceUsdMonth;
  const priceText = price % 1 === 0 ? `$${price}` : `$${price.toFixed(1)}`;
  return `${names[id][locale]} (${priceText}/ay)`;
}

function safeErrorMessage(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : String(error || fallback);
  if (!message || /^\s*</.test(message) || /<\/?html[\s>]/i.test(message)) {
    return fallback;
  }
  return message.length > 280 ? `${message.slice(0, 277)}...` : message;
}

export async function POST(req: NextRequest) {
  try {
    // Dynamic imports keep firebase-admin / nodemailer failures inside this try/catch
    // so clients get JSON instead of a Next.js HTML 500 page.
    const { getAdminAuth, getAdminDb, isFirebaseAdminConfigured, USERS_COLLECTION } =
      await import('@/lib/firebase/admin');
    const { getMembershipNotifyTo, isSmtpConfigured, sendMail } = await import(
      '@/lib/mail'
    );

    const header = req.headers.get('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isFirebaseAdminConfigured()) {
      return NextResponse.json(
        {
          error:
            'Firebase Admin yapılandırılmamış. Vercel Environment Variables içine FIREBASE_ADMIN_CLIENT_EMAIL ve FIREBASE_ADMIN_PRIVATE_KEY ekleyip Redeploy yapın.',
        },
        { status: 503 }
      );
    }

    if (!isSmtpConfigured()) {
      return NextResponse.json(
        {
          error:
            'SMTP yapılandırılmamış. Vercel Environment Variables içine SMTP_USER ve SMTP_PASS (Gmail App Password) ekleyip Redeploy yapın. Yerelde apps/web/.env.local kullanın.',
        },
        { status: 503 }
      );
    }

    const decoded = await getAdminAuth().verifyIdToken(token);
    const body = await req.json().catch(() => ({}));
    const requestedPlanId = body?.requestedPlanId;

    if (!isPlanId(requestedPlanId)) {
      return NextResponse.json({ error: 'Geçersiz üyelik planı' }, { status: 400 });
    }

    const db = getAdminDb();
    const snap = await db.collection(USERS_COLLECTION).doc(decoded.uid).get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'Profil bulunamadı' }, { status: 404 });
    }

    const data = snap.data() as Record<string, unknown>;
    const role = String(data.role || 'user');
    if (role === 'admin') {
      return NextResponse.json(
        { error: 'Admin hesapları üyelik planı değişikliği talep edemez.' },
        { status: 400 }
      );
    }
    if (!isMemberRole(role)) {
      return NextResponse.json({ error: 'Geçersiz kullanıcı rolü' }, { status: 400 });
    }

    const currentPlanId = planIdFromRole(role);
    if (currentPlanId === requestedPlanId) {
      return NextResponse.json(
        { error: 'Zaten bu üyelik planındasınız.' },
        { status: 400 }
      );
    }

    const displayName = String(data.displayName || decoded.name || '');
    const email = String(data.email || decoded.email || '');
    const status = String(data.status || '');
    const currentLabel = planLabel(currentPlanId, 'tr');
    const requestedLabel = planLabel(requestedPlanId, 'tr');
    const to = getMembershipNotifyTo();
    const requestedAt = new Date().toISOString();

    const subject = `[Asset Tracker] Üyelik plan değişikliği talebi — ${displayName || email}`;
    const text = [
      'Yeni bir üyelik planı değişikliği talebi alındı.',
      '',
      '— Kullanıcı bilgileri —',
      `UID: ${decoded.uid}`,
      `Ad: ${displayName || '—'}`,
      `E-posta: ${email || '—'}`,
      `Durum: ${status || '—'}`,
      `Rol (şu an): ${role}`,
      '',
      '— Plan değişikliği —',
      `Mevcut plan: ${currentLabel}`,
      `Talep edilen plan: ${requestedLabel}`,
      `Talep zamanı (UTC): ${requestedAt}`,
      '',
      'Bu talep kullanıcı uygulaması üzerinden onaylanarak gönderilmiştir.',
    ].join('\n');

    await sendMail({
      to,
      subject,
      text,
      replyTo: email || undefined,
    });

    return NextResponse.json({
      ok: true,
      to,
      currentPlanId,
      requestedPlanId,
    });
  } catch (error: unknown) {
    console.error('POST /api/membership/change-request', error);
    return NextResponse.json(
      {
        error: safeErrorMessage(
          error,
          'Sunucu hatası (HTTP 500). Vercel Function Logs’a bakın.'
        ),
      },
      { status: 500 }
    );
  }
}
