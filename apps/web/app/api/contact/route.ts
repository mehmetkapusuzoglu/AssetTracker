import { NextRequest, NextResponse } from 'next/server';
import { getMembershipNotifyTo, isSmtpConfigured, sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function clean(value: unknown, max = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
}

export async function POST(req: NextRequest) {
  try {
    if (!isSmtpConfigured()) {
      return NextResponse.json(
        {
          error:
            'SMTP yapılandırılmamış. SMTP_USER / SMTP_PASS ayarlarını kontrol edin.',
        },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const name = clean(body?.name, 120);
    const email = clean(body?.email, 200);
    const phone = clean(body?.phone, 40);
    const subject = clean(body?.subject, 200);
    const message = clean(body?.message, 5000);

    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { error: 'Ad/soyad, e-posta, konu ve mesaj zorunludur.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Geçerli bir e-posta girin.' }, { status: 400 });
    }

    const to = getMembershipNotifyTo();
    const mailSubject = `[Asset Tracker] İletişim: ${subject}`;
    const text = [
      'Yeni bir iletişim formu mesajı alındı.',
      '',
      `Ad/Soyad: ${name}`,
      `E-posta: ${email}`,
      `Telefon: ${phone || '—'}`,
      `Konu: ${subject}`,
      '',
      '— Mesaj —',
      message,
    ].join('\n');

    const html = `
      <div style="font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;line-height:1.5">
        <h2 style="margin:0 0 12px;font-size:18px">İletişim formu</h2>
        <p style="margin:0 0 8px"><strong>Ad/Soyad:</strong> ${escapeHtml(name)}</p>
        <p style="margin:0 0 8px"><strong>E-posta:</strong> ${escapeHtml(email)}</p>
        <p style="margin:0 0 8px"><strong>Telefon:</strong> ${escapeHtml(phone || '—')}</p>
        <p style="margin:0 0 16px"><strong>Konu:</strong> ${escapeHtml(subject)}</p>
        <div style="padding:12px 14px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;white-space:pre-wrap">${escapeHtml(message)}</div>
      </div>
    `;

    await sendMail({
      to,
      subject: mailSubject,
      text,
      html,
      replyTo: email,
    });

    return NextResponse.json({ ok: true, to });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Mail gönderilemedi';
    console.error('POST /api/contact', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
