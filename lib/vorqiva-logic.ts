import type { SampleSite, TierConfig, TierId } from './vorqiva-config';

export function calculateSavings(regularPrice: number, salePrice: number): number {
  return Math.max(0, Math.round(regularPrice - salePrice));
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function formatPhoneNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 10);
  if (digits.length === 0) return '';
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isValidUSPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length === 10;
}

export function getSitesForTier(sites: SampleSite[], tier: TierId): SampleSite[] {
  return sites.filter((s) => s.tier === tier).sort((a, b) => a.rank - b.rank);
}

export function findNextOpenSite(
  tierSites: SampleSite[],
  currentIndex: number,
): { site: SampleSite | null; index: number } {
  if (tierSites.length === 0) return { site: null, index: -1 };
  for (let offset = 1; offset <= tierSites.length; offset++) {
    const idx = (currentIndex + offset) % tierSites.length;
    if (!tierSites[idx].locked) {
      return { site: tierSites[idx], index: idx };
    }
  }
  return { site: null, index: -1 };
}

export function resolveSiteSelection(
  tierSites: SampleSite[],
  requestedIndex: number,
): {
  site: SampleSite | null;
  index: number;
  wasLocked: boolean;
} {
  if (tierSites.length === 0) {
    return { site: null, index: -1, wasLocked: false };
  }
  const safeIdx = ((requestedIndex % tierSites.length) + tierSites.length) % tierSites.length;
  const candidate = tierSites[safeIdx];
  if (!candidate.locked) {
    return { site: candidate, index: safeIdx, wasLocked: false };
  }
  const next = findNextOpenSite(tierSites, safeIdx);
  return { site: next.site, index: next.index, wasLocked: true };
}

export type DesignSlotStatus = 'open' | 'soon' | 'booked';

export interface TierDesignSlot {
  slotId: string;
  tier: TierId;
  slotIndex: number;
  title: string;
  status: DesignSlotStatus;
  locked: boolean;
  hue: number;
  site: SampleSite | null;
}

function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildTierDesignSlots(
  sites: SampleSite[],
  tier: TierId,
  tierIndex: number,
  totalSlots = 5,
  openSlotLimit = 3,
  seed = 1337,
): TierDesignSlot[] {
  const tierSites = getSitesForTier(sites, tier);
  const rng = createSeededRng(seed + (tierIndex + 1) * 104729);

  const clampedOpen = Math.max(0, Math.min(totalSlots, Math.max(openSlotLimit, tierSites.length)));
  const openSitePool = shuffleWithRng(
    Array.from({ length: clampedOpen }, (_, k) => tierSites[k] ?? null),
    rng,
  );
  const slotAssignments = shuffleWithRng(
    [
      ...openSitePool.map((site) => ({ booked: false, site })),
      ...Array.from({ length: totalSlots - clampedOpen }, () => ({ booked: true, site: null })),
    ],
    rng,
  );

  const slots: TierDesignSlot[] = [];
  for (let i = 0; i < totalSlots; i++) {
    const hue = (tierIndex * 70 + i * 37 + 215) % 360;
    const assigned = slotAssignments[i];
    const isBookedSlot = assigned.booked;
    const matchedSite = assigned.site;

    let status: DesignSlotStatus = 'booked';
    if (!isBookedSlot) {
      status = matchedSite ? 'open' : 'soon';
    }

    slots.push({
      slotId: `c-${tier}-${i}`,
      tier,
      slotIndex: i,
      title: `Design ${i + 1}`,
      status,
      locked: isBookedSlot || Boolean(matchedSite?.locked),
      hue,
      site: matchedSite,
    });
  }

  return slots;
}

export interface ClaimSubmissionPayload {
  bookingId?: string;
  bookingCode?: string;
  name: string;
  phone: string;
  email?: string;
  businessName?: string;
  businessPhone?: string;
  serviceAreas?: string;
  timings?: string;
  experience?: string;
  teamCount?: string;
  tier: TierId | 'custom';
  site: string;
  selectedLabel?: string;
  demoDate?: string;
  demoTime?: string;
  timezone?: string;
  slotKey?: string;
  notes?: string;
  newsletter: boolean;
}

export function buildClaimPayload(input: {
  bookingId?: string;
  bookingCode?: string;
  name: string;
  phone: string;
  email?: string;
  businessName?: string;
  businessPhone?: string;
  serviceAreas?: string;
  timings?: string;
  experience?: string;
  teamCount?: string;
  tier: TierConfig | { id: 'custom'; label: string };
  site: SampleSite | null;
  selectedLabel?: string;
  demoDate?: string;
  demoTime?: string;
  timezone?: string;
  slotKey?: string;
  notes?: string;
  newsletter: boolean;
}): ClaimSubmissionPayload {
  const payload: ClaimSubmissionPayload = {
    name: input.name.trim(),
    phone: formatPhoneNumber(input.phone),
    tier: input.tier.id,
    site: input.site ? input.site.url : 'custom-package',
    newsletter: Boolean(input.newsletter),
  };
  if (input.bookingId?.trim()) payload.bookingId = input.bookingId.trim();
  if (input.bookingCode?.trim()) payload.bookingCode = input.bookingCode.trim();
  if (input.selectedLabel?.trim()) payload.selectedLabel = input.selectedLabel.trim();
  if (input.email?.trim()) payload.email = input.email.trim();
  if (input.businessName?.trim()) payload.businessName = input.businessName.trim();
  if (input.businessPhone?.trim()) payload.businessPhone = formatPhoneNumber(input.businessPhone);
  if (input.serviceAreas?.trim()) payload.serviceAreas = input.serviceAreas.trim();
  if (input.timings?.trim()) payload.timings = input.timings.trim();
  if (input.experience?.trim()) payload.experience = input.experience.trim();
  if (input.teamCount?.trim()) payload.teamCount = input.teamCount.trim();
  if (input.demoDate?.trim()) payload.demoDate = input.demoDate.trim();
  if (input.demoTime?.trim()) payload.demoTime = input.demoTime.trim();
  if (input.timezone?.trim()) payload.timezone = input.timezone.trim();
  if (input.slotKey?.trim()) payload.slotKey = input.slotKey.trim();
  if (input.notes?.trim()) payload.notes = input.notes.trim();
  return payload;
}
