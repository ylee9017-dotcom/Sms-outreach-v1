import nodemailer from 'nodemailer';
import { VORQIVA_CONFIG } from './vorqiva-config';
import {
  escapeHtml,
  isValidEmailAddress,
  sanitizeEmailHeader,
  validateWebhookUrl,
  type EmailDeliveryStatus,
} from './booking-slots';

export interface BookingEmailPayload {
  bookingCode: string;
  name: string;
  phone: string;
  email: string;
  businessName: string;
  businessPhone: string;
  serviceAreas: string;
  timings: string;
  experience: string;
  teamCount: string;
  tier: string;
  site: string;
  selectedLabel: string;
  demoDate: string;
  demoTime: string;
  timezone: string;
  notes: string;
  newsletter: boolean;
}

export interface MailTransportStatus {
  configured: boolean;
  provider: 'resend' | 'smtp' | 'webhook' | 'none';
  notifyEmail: string;
}

export interface MailDispatchResult {
  emailStatus: EmailDeliveryStatus;
  provider: 'resend' | 'smtp' | 'webhook' | 'none';
  notifyEmail: string;
  error?: string;
}

export function resolveNotifyRecipients(): string[] {
  const raw = process.env.BOOKING_NOTIFY_EMAIL?.trim();
  if (raw) {
    const parsed = raw
      .split(',')
      .map((entry) => sanitizeEmailHeader(entry))
      .filter((entry) => isValidEmailAddress(entry));
    if (parsed.length > 0) return Array.from(new Set(parsed));
  }

  const defaults = [VORQIVA_CONFIG.email, 'ylee9017@gmail.com'];
  const smtpUser = process.env.SMTP_USER?.trim();
  if (smtpUser && isValidEmailAddress(smtpUser)) {
    defaults.push(sanitizeEmailHeader(smtpUser));
  }
  return Array.from(new Set(defaults.filter((entry) => isValidEmailAddress(entry))));
}

export function getMailTransportStatus(): MailTransportStatus {
  const recipients = resolveNotifyRecipients();
  const notifyEmail = recipients.join(', ');

  if (process.env.RESEND_API_KEY?.trim()) {
    return { configured: true, provider: 'resend', notifyEmail };
  }
  if (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
    return { configured: true, provider: 'smtp', notifyEmail };
  }
  if (process.env.VORQIVA_LEAD_WEBHOOK_URL?.trim()) {
    return { configured: true, provider: 'webhook', notifyEmail };
  }
  return { configured: false, provider: 'none', notifyEmail };
}

export async function verifyMailTransport(): Promise<{
  verified: boolean;
  provider: MailTransportStatus['provider'];
  reason?: string;
}> {
  const status = getMailTransportStatus();
  if (!status.configured) {
    return { verified: false, provider: 'none', reason: 'Mail transport not configured.' };
  }
  if (status.provider !== 'smtp') {
    return { verified: true, provider: status.provider };
  }
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpUser = process.env.SMTP_USER?.trim() || '';
  const rawSmtpPass = process.env.SMTP_PASS?.trim() || '';
  const smtpPass = smtpHost.toLowerCase().includes('gmail.com')
    ? rawSmtpPass.replace(/\s+/g, '')
    : rawSmtpPass;

  if (!smtpUser.includes('@') && smtpHost.toLowerCase().includes('gmail.com')) {
    return {
      verified: false,
      provider: 'smtp',
      reason: 'SMTP_USER must be your full Gmail email address (e.g. ylee9017@gmail.com).',
    };
  }

  try {
    const smtpPort = Number(process.env.SMTP_PORT || '465');
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number.isFinite(smtpPort) ? smtpPort : 465,
      secure: (Number.isFinite(smtpPort) ? smtpPort : 465) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    await transporter.verify();
    return { verified: true, provider: 'smtp' };
  } catch (err) {
    return {
      verified: false,
      provider: 'smtp',
      reason: err instanceof Error ? err.message : 'SMTP authentication failed.',
    };
  }
}

export function buildBookingEmailText(booking: BookingEmailPayload): string {
  return [
    `New Demo Booking — ${booking.bookingCode}`,
    '',
    `Package & Design: ${booking.selectedLabel || booking.tier}`,
    `Sample URL: ${booking.site}`,
    `Scheduled Demo: ${booking.demoDate || 'ASAP'} at ${booking.demoTime || 'Flexible'} (${booking.timezone || 'Local'})`,
    '',
    'Client & Business Info:',
    `- Name: ${booking.name}`,
    `- Phone: ${booking.phone}`,
    `- Business Name: ${booking.businessName || '-'}`,
    `- Business Phone: ${booking.businessPhone || booking.phone}`,
    `- Client Email: ${booking.email || '-'}`,
    `- Service Areas: ${booking.serviceAreas || '-'}`,
    `- Operating Timings: ${booking.timings || '-'}`,
    `- Experience: ${booking.experience || '-'}`,
    `- Team Members: ${booking.teamCount || '-'}`,
    `- Notes: ${booking.notes || '-'}`,
    `- Newsletter Opt-in: ${booking.newsletter ? 'Yes' : 'No'}`,
  ].join('\n');
}

export function buildBookingEmailHtml(booking: BookingEmailPayload): string {
  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e3e6ef;color:#5b6275;font-size:13px;width:160px;">${escapeHtml(label)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e3e6ef;color:#12151f;font-size:13px;font-weight:600;">${escapeHtml(value || '-')}</td>
    </tr>
  `;

  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f6f7fb;padding:24px;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #e3e6ef;border-radius:14px;overflow:hidden;">
        <div style="background:#2f5bea;color:#ffffff;padding:18px 22px;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;opacity:0.9;">
            VORQIVA Demo Booking
          </div>
          <h1 style="margin:4px 0 0;font-size:20px;font-weight:800;">
            ${escapeHtml(booking.bookingCode)} · ${escapeHtml(booking.name)}
          </h1>
        </div>
        <div style="padding:18px 22px;">
          <p style="margin:0 0 14px;font-size:14px;color:#12151f;">
            <strong>Demo Scheduled:</strong>
            ${escapeHtml(booking.demoDate || 'Not set')} at ${escapeHtml(booking.demoTime || 'Not set')}
            (${escapeHtml(booking.timezone || 'Local')})
          </p>
          <table style="width:100%;border-collapse:collapse;border:1px solid #e3e6ef;border-radius:8px;">
            ${row('Package & Design', booking.selectedLabel || booking.tier)}
            ${row('Sample URL', booking.site)}
            ${row('Client Name', booking.name)}
            ${row('Phone', booking.phone)}
            ${row('Business Name', booking.businessName)}
            ${row('Business Phone', booking.businessPhone || booking.phone)}
            ${row('Client Email', booking.email)}
            ${row('Service Areas', booking.serviceAreas)}
            ${row('Timings', booking.timings)}
            ${row('Experience', booking.experience)}
            ${row('Team Count', booking.teamCount)}
            ${row('Notes', booking.notes)}
            ${row('Newsletter', booking.newsletter ? 'Yes' : 'No')}
          </table>
        </div>
      </div>
    </div>
  `;
}

export async function sendBookingNotificationEmail(
  booking: BookingEmailPayload,
): Promise<MailDispatchResult> {
  const recipients = resolveNotifyRecipients();
  const notifyEmail = recipients.join(', ');
  const subject = sanitizeEmailHeader(
    `New Demo Booking (${booking.bookingCode}): ${booking.businessName || booking.name} — ${booking.demoDate} ${booking.demoTime}`,
  );
  const textBody = buildBookingEmailText(booking);
  const htmlBody = buildBookingEmailHtml(booking);
  const replyTo = isValidEmailAddress(booking.email) ? sanitizeEmailHeader(booking.email) : undefined;

  let dispatched = false;
  let provider: MailDispatchResult['provider'] = 'none';
  let lastError: string | undefined;

  // 1. Resend API (HTTPS)
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (resendApiKey) {
    try {
      const fromAddress =
        process.env.EMAIL_FROM?.trim() || 'VORQIVA Bookings <onboarding@resend.dev>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: sanitizeEmailHeader(fromAddress),
          to: recipients,
          ...(replyTo ? { reply_to: replyTo } : {}),
          subject,
          html: htmlBody,
          text: textBody,
        }),
      });
      if (res.ok) {
        dispatched = true;
        provider = 'resend';
      } else {
        lastError = `Resend responded with HTTP ${res.status}`;
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Resend dispatch failed';
    }
  }

  // 2. Nodemailer SMTP (supports Gmail App Passwords & custom SMTP)
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpUser = process.env.SMTP_USER?.trim();
  const rawSmtpPass = process.env.SMTP_PASS?.trim();
  const smtpPass =
    rawSmtpPass && smtpHost.toLowerCase().includes('gmail.com')
      ? rawSmtpPass.replace(/\s+/g, '')
      : rawSmtpPass;
  if (!dispatched && smtpUser && smtpPass) {
    try {
      const smtpPort = Number(process.env.SMTP_PORT || '465');
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 465,
        secure: (Number.isFinite(smtpPort) ? smtpPort : 465) === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: sanitizeEmailHeader(process.env.EMAIL_FROM?.trim() || `VORQIVA <${smtpUser}>`),
        to: recipients,
        ...(replyTo ? { replyTo } : {}),
        subject,
        text: textBody,
        html: htmlBody,
      });
      dispatched = true;
      provider = 'smtp';
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'SMTP dispatch failed';
    }
  }

  // 3. Optional validated lead webhook (Zapier / Make / Formspree)
  const rawWebhook = process.env.VORQIVA_LEAD_WEBHOOK_URL?.trim();
  if (rawWebhook) {
    const safeWebhook = validateWebhookUrl(rawWebhook);
    if (safeWebhook) {
      try {
        const res = await fetch(safeWebhook, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...booking,
            notifyEmail,
            receivedAt: new Date().toISOString(),
          }),
        });
        if (res.ok && !dispatched) {
          dispatched = true;
          provider = 'webhook';
        }
      } catch (err) {
        if (!lastError) {
          lastError = err instanceof Error ? err.message : 'Webhook dispatch failed';
        }
      }
    }
  }

  if (dispatched) {
    return { emailStatus: 'sent', provider, notifyEmail };
  }

  const transport = getMailTransportStatus();
  if (!transport.configured) {
    return { emailStatus: 'not_configured', provider: 'none', notifyEmail };
  }

  return {
    emailStatus: 'failed',
    provider: transport.provider,
    notifyEmail,
    error: lastError,
  };
}
