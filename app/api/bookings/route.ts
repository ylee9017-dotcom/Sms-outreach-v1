import { NextRequest, NextResponse } from 'next/server';
import { isValidUSPhone } from '@/lib/vorqiva-logic';
import {
  generateBookingCode,
  isValidEmailAddress,
  isValidIsoDate,
  sanitizeEmailHeader,
} from '@/lib/booking-slots';
import {
  buildBookingEmailText,
  getMailTransportStatus,
  resolveNotifyRecipients,
  sendBookingNotificationEmail,
  verifyMailTransport,
  type BookingEmailPayload,
} from '@/lib/booking-mailer';

function str(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export async function GET(req: NextRequest) {
  const status = getMailTransportStatus();
  const shouldVerify = req.nextUrl.searchParams.get('verify') === '1';
  if (!shouldVerify) {
    return NextResponse.json({
      ok: true,
      mailConfigured: status.configured,
      provider: status.provider,
      notifyEmail: status.notifyEmail,
    });
  }
  const check = await verifyMailTransport();
  return NextResponse.json({
    ok: true,
    mailConfigured: status.configured,
    provider: status.provider,
    notifyEmail: status.notifyEmail,
    smtpVerified: check.verified,
    ...(check.reason ? { reason: check.reason } : {}),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const name = str(body?.name, 120);
    const phone = str(body?.phone, 30);
    const email = str(body?.email, 160);
    const businessName = str(body?.businessName, 120);
    const businessPhone = str(body?.businessPhone, 30);
    const serviceAreas = str(body?.serviceAreas, 240);
    const timings = str(body?.timings, 120);
    const experience = str(body?.experience, 80);
    const teamCount = str(body?.teamCount, 80);
    const tier = str(body?.tier, 32);
    const site = str(body?.site, 300) || (tier === 'custom' ? 'custom-package' : '');
    const selectedLabel = str(body?.selectedLabel, 160);
    const demoDate = str(body?.demoDate, 10);
    const demoTime = str(body?.demoTime, 24);
    const timezone = str(body?.timezone, 64);
    const notes = str(body?.notes, 500);
    const bookingCode = str(body?.bookingCode, 24) || generateBookingCode();
    const newsletter = Boolean(body?.newsletter);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!isValidUSPhone(phone)) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit US phone number.' },
        { status: 400 },
      );
    }
    if (email && !isValidEmailAddress(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address or leave it blank.' },
        { status: 400 },
      );
    }
    if (!['budget', 'value', 'top', 'custom'].includes(tier)) {
      return NextResponse.json({ error: 'Please pick a valid package.' }, { status: 400 });
    }
    if (!site) {
      return NextResponse.json({ error: 'Please pick a design first.' }, { status: 400 });
    }
    if (demoDate && !isValidIsoDate(demoDate)) {
      return NextResponse.json({ error: 'Please choose a valid demo date.' }, { status: 400 });
    }

    const bookingPayload: BookingEmailPayload = {
      bookingCode,
      name,
      phone,
      email,
      businessName,
      businessPhone,
      serviceAreas,
      timings,
      experience,
      teamCount,
      tier,
      site,
      selectedLabel: selectedLabel || tier,
      demoDate,
      demoTime,
      timezone,
      notes,
      newsletter,
    };

    const dispatch = await sendBookingNotificationEmail(bookingPayload);
    const notifyRecipient = resolveNotifyRecipients().join(',');
    const subject = sanitizeEmailHeader(
      `New Demo Booking (${bookingCode}): ${businessName || name}`,
    );
    const mailBody = buildBookingEmailText(bookingPayload);
    const mailtoUrl = `mailto:${notifyRecipient}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(mailBody)}`;
    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      notifyRecipient,
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody)}`;

    return NextResponse.json({
      ok: true,
      bookingCode,
      emailStatus: dispatch.emailStatus,
      provider: dispatch.provider,
      notifyEmail: dispatch.notifyEmail,
      mailtoUrl,
      gmailComposeUrl,
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
