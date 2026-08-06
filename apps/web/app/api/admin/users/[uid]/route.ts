import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminAuth, getAdminDb, USERS_COLLECTION } from '@/lib/firebase/admin';
import { isSmtpConfigured, sendMail } from '@/lib/mail';
import { buildAccountApprovedEmail, buildAccountRejectedEmail } from '@/lib/mail-templates';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function requireAdmin(req: NextRequest) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const decoded = await getAdminAuth().verifyIdToken(token);
  const db = getAdminDb();
  const snap = await db.collection(USERS_COLLECTION).doc(decoded.uid).get();
  if (!snap.exists || snap.data()?.role !== 'admin') {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { uid: decoded.uid };
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { uid: string } }
) {
  try {
    const gate = await requireAdmin(req);
    if ('error' in gate && gate.error) return gate.error;

    const targetUid = params.uid;
    if (!targetUid) {
      return NextResponse.json({ error: 'Missing uid' }, { status: 400 });
    }

    const body = await req.json();
    const status = body?.status;
    if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    const role = body?.role;
    const update: Record<string, unknown> = {
      status,
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (role === 'admin' || role === 'user' || role === 'userEssentials' || role === 'userPremium') {
      update.role = role;
    }

    const db = getAdminDb();
    const ref = db.collection(USERS_COLLECTION).doc(targetUid);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const existing = snap.data() as Record<string, unknown>;
    const previousStatus = String(existing.status || '');
    const nextRole =
      typeof update.role === 'string' ? String(update.role) : String(existing.role || 'user');

    await ref.update(update);

    let statusEmailSent: boolean | null = null;
    let statusEmailError: string | null = null;

    const shouldNotifyApproval = status === 'approved' && previousStatus !== 'approved';
    const shouldNotifyRejection = status === 'rejected' && previousStatus !== 'rejected';

    if (shouldNotifyApproval || shouldNotifyRejection) {
      const userEmail = String(existing.email || '').trim();
      if (userEmail && isSmtpConfigured()) {
        try {
          const mail = shouldNotifyApproval
            ? buildAccountApprovedEmail({
                displayName: String(existing.displayName || ''),
                email: userEmail,
                role: nextRole,
              })
            : buildAccountRejectedEmail({
                displayName: String(existing.displayName || ''),
                email: userEmail,
              });
          await sendMail({
            to: userEmail,
            subject: mail.subject,
            text: mail.text,
            html: mail.html,
          });
          statusEmailSent = true;
        } catch (mailError: unknown) {
          statusEmailSent = false;
          statusEmailError =
            mailError instanceof Error ? mailError.message : 'Status email failed';
          console.error('Status email failed for', targetUid, mailError);
        }
      } else if (userEmail && !isSmtpConfigured()) {
        statusEmailSent = false;
        statusEmailError = 'SMTP is not configured';
      }
    }

    return NextResponse.json({
      ok: true,
      uid: targetUid,
      status,
      role: nextRole,
      approvalEmailSent: shouldNotifyApproval ? statusEmailSent : null,
      approvalEmailError: shouldNotifyApproval ? statusEmailError : null,
      rejectionEmailSent: shouldNotifyRejection ? statusEmailSent : null,
      rejectionEmailError: shouldNotifyRejection ? statusEmailError : null,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update user';
    console.error('PATCH /api/admin/users/[uid]', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
