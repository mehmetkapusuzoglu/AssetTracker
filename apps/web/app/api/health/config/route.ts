import { NextResponse } from 'next/server';
import { isFirebaseConfigured } from '@/lib/firebase/client';
import { isSmtpConfigured } from '@/lib/mail';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Non-secret health probe for Vercel env wiring (Firebase + SMTP).
 * Does not expose key values.
 */
export async function GET() {
  let firebaseAdmin = false;
  try {
    const { isFirebaseAdminConfigured } = await import('@/lib/firebase/admin');
    firebaseAdmin = isFirebaseAdminConfigured();
  } catch {
    firebaseAdmin =
      Boolean(process.env.FIREBASE_ADMIN_CLIENT_EMAIL?.trim()) &&
      Boolean(process.env.FIREBASE_ADMIN_PRIVATE_KEY?.trim());
  }

  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = process.env.SMTP_PORT?.trim() || '587';

  return NextResponse.json({
    ok: true,
    firebasePublic: isFirebaseConfigured(),
    firebaseAdmin,
    smtp: isSmtpConfigured(),
    smtpHost,
    smtpPort,
    appUrl: process.env.NEXT_PUBLIC_APP_URL || null,
    missingHints: [
      !isFirebaseConfigured() ? 'NEXT_PUBLIC_FIREBASE_API_KEY (and related NEXT_PUBLIC_FIREBASE_*)' : null,
      !firebaseAdmin ? 'FIREBASE_ADMIN_CLIENT_EMAIL / FIREBASE_ADMIN_PRIVATE_KEY' : null,
      !isSmtpConfigured() ? 'SMTP_USER / SMTP_PASS' : null,
    ].filter(Boolean),
  });
}
