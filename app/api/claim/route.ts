import { NextRequest, NextResponse } from 'next/server';
import { isValidUSPhone } from '@/lib/vorqiva-logic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
    const tier = typeof body?.tier === 'string' ? body.tier.trim() : '';
    const site = typeof body?.site === 'string' ? body.site.trim() : '';
    const newsletter = Boolean(body?.newsletter);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
    }
    if (!isValidUSPhone(phone)) {
      return NextResponse.json({ error: 'Please enter a valid 10-digit US phone number.' }, { status: 400 });
    }
    if (!tier || (!site && tier !== 'custom')) {
      return NextResponse.json({ error: 'Please pick a design first.' }, { status: 400 });
    }

    const externalWebhook = process.env.VORQIVA_LEAD_WEBHOOK_URL;
    if (externalWebhook) {
      await fetch(externalWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...body,
          name,
          phone,
          tier,
          site: site || 'custom-package',
          newsletter,
          receivedAt: new Date().toISOString(),
        }),
      });
    }

    return NextResponse.json({
      ok: true,
      received: {
        name,
        phone,
        tier,
        site: site || 'custom-package',
        newsletter,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
