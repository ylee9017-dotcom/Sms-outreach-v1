import test from 'node:test';
import assert from 'node:assert/strict';
import { VORQIVA_CONFIG } from './vorqiva-config';
import {
  buildClaimPayload,
  calculateSavings,
  findNextOpenSite,
  formatCurrency,
  formatPhoneNumber,
  getSitesForTier,
  isValidUSPhone,
  resolveSiteSelection,
} from './vorqiva-logic';

test('calculateSavings computes exact Christmas savings from config', () => {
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

test('config assigns 2 top, 3 value, 3 budget sites with budget 1st, top last, brooklyn top #1, and beacon budget #7', () => {
  assert.deepEqual(VORQIVA_CONFIG.tierOrder, ['budget', 'value', 'top']);
  const topSites = getSitesForTier(VORQIVA_CONFIG.sites, 'top');
  const budgetSites = getSitesForTier(VORQIVA_CONFIG.sites, 'budget');
  assert.equal(topSites.length, 2);
  assert.equal(getSitesForTier(VORQIVA_CONFIG.sites, 'value').length, 3);
  assert.equal(budgetSites.length, 3);
  assert.equal(topSites[0]?.id, 'brooklyn-roadside');
  assert.equal(budgetSites[1]?.id, 'beacon-roadside');
  assert.equal(VORQIVA_CONFIG.sites.every((s) => s.locked === false), true);
});

test('resolveSiteSelection skips locked sites and advances to next open site', () => {
  const sites = getSitesForTier(VORQIVA_CONFIG.sites, 'value').map((s, idx) =>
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
  assert.equal(VORQIVA_CONFIG.website, 'https://vorqiva.vercel.app');
  assert.equal(VORQIVA_CONFIG.phoneDisplay, '+1 (909) 515-7207');
  assert.equal(VORQIVA_CONFIG.phoneHref, 'tel:+19095157207');

  // Secondary links
  assert.equal(VORQIVA_CONFIG.socials.instagramUrl, 'https://instagram.com/vorq.iva');
  assert.equal(VORQIVA_CONFIG.socials.tiktokUrl, 'https://tiktok.com/@vorq.iva');
  assert.equal(VORQIVA_CONFIG.socials.facebookUrl, 'https://www.facebook.com/share/1Vfy5Ca86w/');
});

