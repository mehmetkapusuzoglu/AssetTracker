import { planIdFromRole } from '@/lib/membership';

const PLAN_LABELS = {
  standard: { tr: 'Standart', en: 'Standard' },
  essentials: { tr: 'Essentials', en: 'Essentials' },
  premium: { tr: 'Premium', en: 'Premium' },
} as const;

export function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    'http://localhost:3000';
  return raw.replace(/\/$/, '');
}

export function buildAccountApprovedEmail(options: {
  displayName: string;
  email: string;
  role?: string | null;
}): { subject: string; text: string; html: string } {
  const name = options.displayName.trim() || options.email || 'üye';
  const planId = planIdFromRole(options.role);
  const planTr = PLAN_LABELS[planId].tr;
  const planEn = PLAN_LABELS[planId].en;
  const loginUrl = `${getAppBaseUrl()}/login`;

  const subject = `Asset Tracker — Hesabınız onaylandı / Your account is approved`;

  const text = [
    `Merhaba ${name},`,
    '',
    'Asset Tracker hesabınız yönetici tarafından onaylandı. Artık üyelik planınıza göre uygulamayı kullanabilirsiniz.',
    `Üyelik planı: ${planTr}`,
    `Giriş: ${loginUrl}`,
    '',
    '---',
    '',
    `Hello ${name},`,
    '',
    'Your Asset Tracker account has been approved by an administrator. You can now use the app according to your membership plan.',
    `Membership plan: ${planEn}`,
    `Sign in: ${loginUrl}`,
    '',
    'Asset Tracker',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Asset Tracker</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0284c7,#0ea5e9 55%,#f59e0b);padding:28px 28px 24px;">
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.9);font-weight:700;">Asset Tracker</div>
              <div style="margin-top:10px;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">Hesabınız onaylandı</div>
              <div style="margin-top:4px;font-size:14px;color:rgba(255,255,255,0.92);">Your account has been approved</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                Merhaba <strong style="color:#0f172a;">${escapeHtml(name)}</strong>,
              </p>
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                Asset Tracker hesabınız yönetici tarafından onaylandı. Artık üyelik planınıza göre uygulamayı kullanabilirsiniz.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background:#f0f9ff;border:1px solid #bae6fd;border-radius:12px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <div style="font-size:12px;color:#0369a1;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;">Üyelik planı / Plan</div>
                    <div style="margin-top:6px;font-size:16px;font-weight:700;color:#0c4a6e;">${escapeHtml(planTr)} <span style="font-weight:500;color:#64748b;">/ ${escapeHtml(planEn)}</span></div>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#334155;">
                Hello <strong style="color:#0f172a;">${escapeHtml(name)}</strong>, your account is approved. You can sign in and use Asset Tracker with your membership plan.
              </p>
              <a href="${escapeHtml(loginUrl)}" style="display:inline-block;background:linear-gradient(135deg,#0284c7,#0ea5e9 60%,#f59e0b);color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:12px;">
                Giriş yap / Sign in
              </a>
              <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#94a3b8;">
                ${escapeHtml(loginUrl)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid #e2e8f0;background:#f8fafc;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                Bu ileti Asset Tracker tarafından gönderilmiştir.<br/>
                This message was sent by Asset Tracker.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

export function buildAccountRejectedEmail(options: {
  displayName: string;
  email: string;
}): { subject: string; text: string; html: string } {
  const name = options.displayName.trim() || options.email || 'üye';
  const loginUrl = `${getAppBaseUrl()}/login`;
  const plansUrl = `${getAppBaseUrl()}/plans`;

  const subject = `Asset Tracker — Kayıt talebi sonucu / Registration request update`;

  const text = [
    `Merhaba ${name},`,
    '',
    'Asset Tracker kayıt talebiniz şu an için onaylanmadı. Sorularınız için bu e-postaya yanıt verebilir veya assettrackerinfo@gmail.com adresine yazabilirsiniz.',
    `Planlar: ${plansUrl}`,
    '',
    '---',
    '',
    `Hello ${name},`,
    '',
    'Your Asset Tracker registration request was not approved at this time. You can reply to this email or contact assettrackerinfo@gmail.com if you have questions.',
    `Plans: ${plansUrl}`,
    '',
    'Asset Tracker',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Asset Tracker</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0284c7,#0ea5e9 40%,#f43f5e);padding:28px 28px 24px;">
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.9);font-weight:700;">Asset Tracker</div>
              <div style="margin-top:10px;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">Kayıt talebi güncellendi</div>
              <div style="margin-top:4px;font-size:14px;color:rgba(255,255,255,0.92);">Registration request update</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                Merhaba <strong style="color:#0f172a;">${escapeHtml(name)}</strong>,
              </p>
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                Asset Tracker kayıt talebiniz şu an için onaylanmadı. Detay veya itiraz için <strong>assettrackerinfo@gmail.com</strong> adresine yazabilirsiniz.
              </p>
              <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#334155;">
                Hello <strong style="color:#0f172a;">${escapeHtml(name)}</strong>, your registration request was not approved at this time. Please contact <strong>assettrackerinfo@gmail.com</strong> if you need help.
              </p>
              <a href="${escapeHtml(plansUrl)}" style="display:inline-block;background:linear-gradient(135deg,#0284c7,#0ea5e9 60%,#f59e0b);color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:12px;">
                Planları gör / View plans
              </a>
              <p style="margin:22px 0 0;font-size:12px;line-height:1.5;color:#94a3b8;">
                ${escapeHtml(loginUrl)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid #e2e8f0;background:#f8fafc;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                Bu ileti Asset Tracker tarafından gönderilmiştir.<br/>
                This message was sent by Asset Tracker.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

/** Admin inbox notification when a new member registers. */
export function buildNewRegistrationAdminEmail(options: {
  uid: string;
  displayName: string;
  email: string;
  role?: string | null;
  status?: string | null;
  createdAt?: string;
}): { subject: string; text: string; html: string } {
  const name = options.displayName.trim() || options.email || '—';
  const email = options.email.trim() || '—';
  const planId = planIdFromRole(options.role);
  const planTr = PLAN_LABELS[planId].tr;
  const planEn = PLAN_LABELS[planId].en;
  const status = options.status || 'pending';
  const createdAt = options.createdAt || new Date().toISOString();
  const adminUsersUrl = `${getAppBaseUrl()}/admin/users`;

  const subject = `[Asset Tracker] Yeni kullanıcı kaydı — ${name}`;

  const text = [
    'Yeni bir kullanıcı kaydı alındı. Hesap yönetici onayı bekliyor.',
    '',
    '— Kullanıcı bilgileri —',
    `UID: ${options.uid}`,
    `Ad: ${name}`,
    `E-posta: ${email}`,
    `Talep edilen üyelik: ${planTr} / ${planEn}`,
    `Durum: ${status}`,
    `Kayıt zamanı (UTC): ${createdAt}`,
    '',
    `Kullanıcı yönetimi: ${adminUsersUrl}`,
    '',
    'Onay veya red işlemini yönetici panelinden yapabilirsiniz.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Asset Tracker</title>
</head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0284c7,#0ea5e9 55%,#f59e0b);padding:28px 28px 24px;">
              <div style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:rgba(255,255,255,0.9);font-weight:700;">Asset Tracker</div>
              <div style="margin-top:10px;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">Yeni kullanıcı kaydı</div>
              <div style="margin-top:4px;font-size:14px;color:rgba(255,255,255,0.92);">New registration pending approval</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155;">
                Uygulamaya yeni bir üyelik kaydı geldi. Hesap şu an <strong>onay bekliyor</strong>; kullanıcı yönetimi ekranından onaylayabilir veya reddedebilirsiniz.
              </p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:14px 16px;font-size:14px;color:#334155;">
                    <div style="margin-bottom:8px"><strong>Ad:</strong> ${escapeHtml(name)}</div>
                    <div style="margin-bottom:8px"><strong>E-posta:</strong> ${escapeHtml(email)}</div>
                    <div style="margin-bottom:8px"><strong>Üyelik talebi:</strong> ${escapeHtml(planTr)} / ${escapeHtml(planEn)}</div>
                    <div style="margin-bottom:8px"><strong>Durum:</strong> ${escapeHtml(status)}</div>
                    <div style="margin-bottom:8px"><strong>UID:</strong> <span style="font-family:ui-monospace,monospace;font-size:12px">${escapeHtml(options.uid)}</span></div>
                    <div><strong>Zaman (UTC):</strong> ${escapeHtml(createdAt)}</div>
                  </td>
                </tr>
              </table>
              <a href="${escapeHtml(adminUsersUrl)}" style="display:inline-block;background:linear-gradient(135deg,#0284c7,#0ea5e9 60%,#f59e0b);color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:12px;">
                Kullanıcı yönetimine git
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid #e2e8f0;background:#f8fafc;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;text-align:center;">
                Bu ileti Asset Tracker tarafından gönderilmiştir.<br/>
                This message was sent by Asset Tracker.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
