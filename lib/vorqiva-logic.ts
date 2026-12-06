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

export interface ClaimSubmissionPayload {
  name: string;
  phone: string;
  tier: TierId;
  site: string;
  newsletter: boolean;
}

export function buildClaimPayload(input: {
  name: string;
  phone: string;
  tier: TierConfig;
  site: SampleSite;
  newsletter: boolean;
}): ClaimSubmissionPayload {
  return {
    name: input.name.trim(),
    phone: formatPhoneNumber(input.phone),
    tier: input.tier.id,
    site: input.site.url,
    newsletter: Boolean(input.newsletter),
  };
}
