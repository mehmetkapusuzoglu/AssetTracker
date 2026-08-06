const DEFAULT_ADMIN_INBOX = 'assettrackerinfo@gmail.com';

export function getMembershipNotifyTo(): string {
  return process.env.MEMBERSHIP_NOTIFY_TO?.trim() || DEFAULT_ADMIN_INBOX;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.replace(/\s+/g, '').trim()
  );
}

async function createTransport() {
  const nodemailer = (await import('nodemailer')).default;
  const user = process.env.SMTP_USER?.trim();
  // Gmail App Passwords are often copied with spaces; SMTP rejects those.
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, '').trim();
  if (!user || !pass) {
    throw new Error(
      'SMTP is not configured. Set SMTP_USER and SMTP_PASS (Gmail App Password) in Vercel env / .env.local.'
    );
  }

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS: !secure && port === 587,
    auth: { user, pass },
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
  });
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}): Promise<void> {
  try {
    const transporter = await createTransport();
    const fromUser = process.env.SMTP_USER!.trim();
    const fromName = process.env.SMTP_FROM_NAME?.trim() || 'Asset Tracker';

    await transporter.sendMail({
      from: `"${fromName}" <${fromUser}>`,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      text: options.text,
      html: options.html || options.text.replace(/\n/g, '<br/>'),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`SMTP send failed: ${message}`);
  }
}
