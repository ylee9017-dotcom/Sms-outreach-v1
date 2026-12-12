import test from 'node:test';
import assert from 'node:assert/strict';
import { VORQIVA_CONFIG } from './vorqiva-config';
import {
  buildClaimPayload,
  buildTierDesignSlots,
  calculateSavings,
  findNextOpenSite,
  formatCurrency,
  formatPhoneNumber,
  getSitesForTier,
  isValidUSPhone,
  resolveSiteSelection,
} from './vorqiva-logic';

test('calculateSavings computes exact booking savings from config', () => {
  assert.equal(
    calculateSavings(VORQIVA_CONFIG.tiers.budget.regularPrice, VORQIVA_CONFIG.tiers.budget.salePrice),
    151,
  );
  assert.equal(
    calculateSavings(VORQIVA_CONFIG.tiers.value.regularPrice, VORQIVA_CONFIG.tiers.value.salePrice),
    201,
  );
  assert.equal(
    calculateSavings(VORQIVA_CONFIG.tiers.top.regularPrice, VORQIVA_CONFIG.tiers.top.salePrice),
    301,
  );
  assert.equal(formatCurrency(1500), '$1,500');
  assert.equal(formatCurrency(1199), '$1,199');
});

test('formatPhoneNumber progressively formats digits as US number', () => {
  assert.equal(formatPhoneNumber(''), '');
  assert.equal(formatPhoneNumber('909'), '(909');
  assert.equal(formatPhoneNumber('909515'), '(909) 515');
  assert.equal(formatPhoneNumber('9095157207'), '(909) 515-7207');
  assert.equal(formatPhoneNumber('(909) 515-7207 ext 99'), '(909) 515-7207');
  assert.equal(isValidUSPhone('(909) 515-7207'), true);
  assert.equal(isValidUSPhone('909515'), false);
});

test('config assigns 3 top, 2 value, 4 budget sites with budget 1st, top last, brooklyn top #1, united-state-towing top #3, and beacon budget #7', () => {
  assert.deepEqual(VORQIVA_CONFIG.tierOrder, ['budget', 'value', 'top']);
  const topSites = getSitesForTier(VORQIVA_CONFIG.sites, 'top');
  const valueSites = getSitesForTier(VORQIVA_CONFIG.sites, 'value');
  const budgetSites = getSitesForTier(VORQIVA_CONFIG.sites, 'budget');
  assert.equal(topSites.length, 3);
  assert.equal(valueSites.length, 2);
  assert.equal(budgetSites.length, 4);
  assert.equal(topSites[0]?.id, 'brooklyn-roadside');
  assert.equal(topSites[2]?.id, 'united-state-towing');
  assert.equal(budgetSites[1]?.id, 'beacon-roadside');
  assert.equal(budgetSites[3]?.id, 'roadside-rescue');
  assert.equal(VORQIVA_CONFIG.sites.every((s) => s.locked === false), true);
});

test('resolveSiteSelection skips locked sites and advances to next open site', () => {
  const sites = getSitesForTier(VORQIVA_CONFIG.sites, 'budget').map((s, idx) =>
    idx === 1 ? { ...s, locked: true } : s,
  );
  const direct = resolveSiteSelection(sites, 0);
  assert.equal(direct.wasLocked, false);
  assert.equal(direct.index, 0);

  const lockedTap = resolveSiteSelection(sites, 1);
  assert.equal(lockedTap.wasLocked, true);
  assert.equal(lockedTap.index, 2);
  assert.equal(lockedTap.site?.id, sites[2].id);

  const allLocked = sites.map((s) => ({ ...s, locked: true }));
  const noneOpen = findNextOpenSite(allLocked, 0);
  assert.equal(noneOpen.site, null);
  assert.equal(noneOpen.index, -1);
});

test('buildClaimPayload outputs exact schema {name, phone, tier, site, newsletter}', () => {
  const payload = buildClaimPayload({
    name: '  Alex Mercer ',
    phone: '9095157207',
    tier: VORQIVA_CONFIG.tiers.top,
    site: VORQIVA_CONFIG.sites[0],
    newsletter: false,
  });
  assert.deepEqual(payload, {
    name: 'Alex Mercer',
    phone: '(909) 515-7207',
    tier: 'top',
    site: 'https://brooklyn-roadside-site.vercel.app',
    newsletter: false,
  });
});

test('buildClaimPayload correctly includes all business details, service areas, timings, experience & team count', () => {
  const payload = buildClaimPayload({
    name: 'Alex Mercer',
    phone: '9095157207',
    email: 'alex@mercertowing.com',
    businessName: 'Mercer Towing & Recovery',
    businessPhone: '9095550199',
    serviceAreas: 'San Bernardino & Riverside',
    timings: '24/7 Dispatch',
    experience: '8+ Years',
    teamCount: '4-6 Technicians',
    tier: VORQIVA_CONFIG.tiers.budget,
    site: VORQIVA_CONFIG.sites[5],
    newsletter: true,
  });
  assert.equal(payload.email, 'alex@mercertowing.com');
  assert.equal(payload.businessName, 'Mercer Towing & Recovery');
  assert.equal(payload.businessPhone, '(909) 555-0199');
  assert.equal(payload.serviceAreas, 'San Bernardino & Riverside');
  assert.equal(payload.timings, '24/7 Dispatch');
  assert.equal(payload.experience, '8+ Years');
  assert.equal(payload.teamCount, '4-6 Technicians');
  assert.equal(payload.phone, '(909) 515-7207');
});


test('all sample sites use design/color labels with 3 valid hex swatches and no business-written names', () => {
  const forbidden = /\b(Brooklyn|Pinnacle|Ironbridge|United State|Apex|Ironclad|Beacon|Rollback)\b/i;
  for (const site of VORQIVA_CONFIG.sites) {
    assert.equal(forbidden.test(site.name), false, `Unexpected business name in ${site.name}`);
    assert.equal(site.colors.length, 3);
    for (const hex of site.colors) {
      assert.match(hex, /^#[0-9A-Fa-f]{6}$/);
    }
  }
});

test('VORQIVA_CONFIG defines valid primary links (email, website, phone) and secondary links (insta, tiktok, fb)', () => {
  // Primary links
  assert.equal(VORQIVA_CONFIG.email, 'graysonjames.roi@gmail.com');
  assert.equal(VORQIVA_CONFIG.website, 'https://vorqiva.gardentiger1.chatgpt.site/');
  assert.equal(VORQIVA_CONFIG.phoneDisplay, '+1 (909) 515-7207');
  assert.equal(VORQIVA_CONFIG.phoneHref, 'tel:+19095157207');

  // Secondary links
  assert.equal(VORQIVA_CONFIG.socials.instagramUrl, 'https://instagram.com/vorq.iva');
  assert.equal(VORQIVA_CONFIG.socials.tiktokUrl, 'https://tiktok.com/@vorq.iva');
  assert.equal(VORQIVA_CONFIG.socials.facebookUrl, 'https://www.facebook.com/share/1Vfy5Ca86w/');
});

test('buildTierDesignSlots randomizes booked and open slots while preserving open and booked counts', () => {
  const budgetSlots = buildTierDesignSlots(VORQIVA_CONFIG.sites, 'budget', 0, 5, 3, 1337);
  assert.equal(budgetSlots.length, 5);
  assert.equal(budgetSlots.filter((s) => !s.locked).length, 4);
  assert.equal(budgetSlots.filter((s) => s.status === 'booked' && s.locked).length, 1);
  assert.equal(budgetSlots.filter((s) => s.status === 'open').length, 4);
  assert.equal(
    budgetSlots.some((s) => s.site?.url === 'https://roadside-rescue-landing-page-nine.vercel.app'),
    true,
  );

  const topSlots = buildTierDesignSlots(VORQIVA_CONFIG.sites, 'top', 2, 5, 3, 1337);
  assert.equal(topSlots.length, 5);
  assert.equal(topSlots.filter((s) => !s.locked).length, 3);
  assert.equal(topSlots.filter((s) => s.status === 'open').length, 3);
  assert.equal(topSlots.filter((s) => s.status === 'booked').length, 2);
  assert.equal(
    topSlots.some((s) => s.site?.url === 'https://united-state-towing-pro1.vercel.app'),
    true,
  );

  const valueSlots = buildTierDesignSlots(VORQIVA_CONFIG.sites, 'value', 1, 5, 3, 1337);
  assert.equal(valueSlots.filter((s) => s.status === 'open').length, 2);
  assert.equal(valueSlots.filter((s) => s.status === 'soon').length, 1);
  assert.equal(valueSlots.filter((s) => s.status === 'booked').length, 2);

  // Same seed is deterministic; different seeds produce varied layouts
  const repeat = buildTierDesignSlots(VORQIVA_CONFIG.sites, 'budget', 0, 5, 3, 1337);
  assert.deepEqual(
    repeat.map((s) => s.site?.id ?? s.status),
    budgetSlots.map((s) => s.site?.id ?? s.status),
  );
  const alt = buildTierDesignSlots(VORQIVA_CONFIG.sites, 'budget', 0, 5, 3, 98765);
  assert.notDeepEqual(
    alt.map((s) => s.site?.id ?? s.status),
    budgetSlots.map((s) => s.site?.id ?? s.status),
  );
});

import {
  DEMO_TIME_SLOTS,
  escapeHtml,
  getUpcomingDemoDates,
  isValidEmailAddress,
  sanitizeEmailHeader,
  toSlotKey,
  validateWebhookUrl,
} from './booking-slots';

test('buildClaimPayload handles custom-package selections cleanly', () => {
  const payload = buildClaimPayload({
    name: 'Sam Taylor',
    phone: '9095550111',
    businessName: 'Taylor Plumbing',
    tier: { id: 'custom', label: 'Custom professional package' },
    site: null,
    selectedLabel: 'Custom professional package (custom quote)',
    newsletter: true,
  });
  assert.equal(payload.tier, 'custom');
  assert.equal(payload.site, 'custom-package');
  assert.equal(payload.selectedLabel, 'Custom professional package (custom quote)');
});

test('toSlotKey encodes ISO date and demo time slot deterministically', () => {
  assert.equal(toSlotKey('2026-12-08', '10:30 AM'), '2026-12-08_1030');
  assert.equal(toSlotKey('2026-12-08', '03:30 PM'), '2026-12-08_1530');
  assert.equal(DEMO_TIME_SLOTS.length, 6);
});

test('getUpcomingDemoDates skips Sundays and generates requested count', () => {
  const dates = getUpcomingDemoDates(new Date('2026-12-12T12:00:00Z'), 5); // Saturday
  assert.equal(dates.length, 5);
  assert.equal(dates[0]?.dateIso, '2026-12-14'); // skips Sunday 2026-12-13
});

import { resolveNotifyRecipients } from './booking-mailer';

test('email and webhook security helpers escape HTML, strip CRLF, and block local SSRF hosts', () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(sanitizeEmailHeader('Demo\r\nBcc: attacker@evil.com'), 'Demo Bcc: attacker@evil.com');
  assert.equal(isValidEmailAddress('owner@business.com'), true);
  assert.equal(isValidEmailAddress('bad<email>@x.com'), false);
  assert.equal(validateWebhookUrl('http://127.0.0.1:8080/hook'), null);
  assert.equal(validateWebhookUrl('http://169.254.169.254/latest'), null);
  assert.equal(validateWebhookUrl('https://hooks.zapier.com/hooks/catch/123/abc'), 'https://hooks.zapier.com/hooks/catch/123/abc');
});

test('resolveNotifyRecipients defaults to both agency emails when BOOKING_NOTIFY_EMAIL is unset', () => {
  const prev = process.env.BOOKING_NOTIFY_EMAIL;
  delete process.env.BOOKING_NOTIFY_EMAIL;
  try {
    const recipients = resolveNotifyRecipients();
    assert.equal(recipients.includes('graysonjames.roi@gmail.com'), true);
    assert.equal(recipients.includes('ylee9017@gmail.com'), true);
  } finally {
    if (prev !== undefined) process.env.BOOKING_NOTIFY_EMAIL = prev;
  }
});
