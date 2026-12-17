'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { FooterSection } from '@/components/FooterSection';
import { BookingFormCard, type PickedSelection } from '@/components/BookingFormCard';
import { SoldProjectsSection } from '@/components/SoldProjectsSection';
import { VORQIVA_CONFIG, type TierId } from '@/lib/vorqiva-config';
import { buildTierDesignSlots, calculateSavings, formatCurrency } from '@/lib/vorqiva-logic';

function resolveInitialTier(rawTier: string | null): TierId {
  return rawTier && ['budget', 'value', 'top'].includes(rawTier)
    ? (rawTier as TierId)
    : 'budget';
}

function resolveInitialSelection(
  rawTier: string | null,
  rawSample: string | null,
  seed: number,
): PickedSelection | null {
  if (rawTier === 'custom') {
    return {
      kind: 'custom',
      label: 'Custom professional package',
      price: 'custom quote',
    };
  }
  const tierId = resolveInitialTier(rawTier);
  const tierIndex = VORQIVA_CONFIG.tierOrder.indexOf(tierId);
  const slots = buildTierDesignSlots(VORQIVA_CONFIG.sites, tierId, tierIndex, 5, 3, seed);
  const matched = rawSample
    ? slots.find((s) => s.site?.id === rawSample && !s.locked)
    : slots.find((s) => !s.locked);
  if (!matched) return null;
  const t = VORQIVA_CONFIG.tiers[tierId];
  return {
    kind: 'design',
    slotId: matched.slotId,
    tier: tierId,
    designNumber: matched.slotIndex + 1,
    label: `${t.label} · ${matched.title}`,
    price: formatCurrency(t.salePrice),
    regularPrice: formatCurrency(t.regularPrice),
    savings: calculateSavings(t.regularPrice, t.salePrice),
    site: matched.site,
  };
}

function BookPageContent({ seed }: { seed: number }) {
  const searchParams = useSearchParams();
  const rawTier = searchParams.get('tier');
  const rawSample = searchParams.get('sample');

  const [activeTier, setActiveTier] = useState<TierId>(() => resolveInitialTier(rawTier));
  const [selection, setSelection] = useState<PickedSelection | null>(() =>
    resolveInitialSelection(rawTier, rawSample, seed),
  );

  function handleTierPick(tid: TierId) {
    setActiveTier(tid);
    const tierIndex = VORQIVA_CONFIG.tierOrder.indexOf(tid);
    const slots = buildTierDesignSlots(VORQIVA_CONFIG.sites, tid, tierIndex, 5, 3, seed);
    const firstOpen = slots.find((s) => !s.locked);
    if (firstOpen) {
      const t = VORQIVA_CONFIG.tiers[tid];
      setSelection({
        kind: 'design',
        slotId: firstOpen.slotId,
        tier: tid,
        designNumber: firstOpen.slotIndex + 1,
        label: `${t.label} · ${firstOpen.title}`,
        price: formatCurrency(t.salePrice),
        regularPrice: formatCurrency(t.regularPrice),
        savings: calculateSavings(t.regularPrice, t.salePrice),
        site: firstOpen.site,
      });
    }
  }

  const tierIndex = VORQIVA_CONFIG.tierOrder.indexOf(activeTier);
  const currentSlots = buildTierDesignSlots(
    VORQIVA_CONFIG.sites,
    activeTier,
    tierIndex,
    5,
    3,
    seed,
  ).filter((s) => !s.locked);

  return (
    <div className="mx-auto max-w-[860px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <p className="font-[var(--font-display)] text-xs font-bold tracking-[0.08em] uppercase text-[var(--vq-brand)] mb-1.5">
          Book Your Site · Christmas Discount
        </p>
        <h1 className="font-[var(--font-display)] text-[clamp(1.75rem,4.5vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.025em] text-[var(--vq-ink)] [text-wrap:balance]">
          Enter your info &amp; get your link in 1 hour
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[var(--vq-mute)]">
          Pick a package and open design below to lock in your Christmas discount.
        </p>
      </div>

      <SoldProjectsSection compact />

      {/* Quick Package & Design Selector */}
      <div id="tiers" className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {VORQIVA_CONFIG.tierOrder.map((tid) => {
            const t = VORQIVA_CONFIG.tiers[tid];
            const savings = calculateSavings(t.regularPrice, t.salePrice);
            const isSel = selection?.kind !== 'custom' && activeTier === tid;
            return (
              <button
                key={tid}
                type="button"
                onClick={() => handleTierPick(tid)}
                className={`p-3 rounded-[10px] border-2 text-left transition-all ${
                  isSel
                    ? 'border-[var(--vq-brand)] bg-[var(--vq-soft)]'
                    : 'border-[var(--vq-line)] bg-[var(--vq-bg)] hover:border-[var(--vq-brand)]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[var(--vq-ink)] truncate">
                    {t.label}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--vq-ok)] shrink-0 tabular-nums">
                    Save ${savings}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-base font-extrabold text-[var(--vq-brand)] tabular-nums">
                    {formatCurrency(t.salePrice)}
                  </span>
                  <span className="text-xs text-[var(--vq-lock)] line-through tabular-nums">
                    {formatCurrency(t.regularPrice)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentSlots.map((slot) => {
            const isSel = selection?.kind === 'design' && selection.slotId === slot.slotId;
            return (
              <button
                key={slot.slotId}
                type="button"
                onClick={() => {
                  const t = VORQIVA_CONFIG.tiers[activeTier];
                  setSelection({
                    kind: 'design',
                    slotId: slot.slotId,
                    tier: activeTier,
                    designNumber: slot.slotIndex + 1,
                    label: `${t.label} · ${slot.title}`,
                    price: formatCurrency(t.salePrice),
                    regularPrice: formatCurrency(t.regularPrice),
                    savings: calculateSavings(t.regularPrice, t.salePrice),
                    site: slot.site,
                  });
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-[8px] border-2 text-xs font-bold transition-all ${
                  isSel
                    ? 'border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)]'
                    : 'border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] hover:border-[var(--vq-brand)]/60'
                }`}
              >
                {slot.title}
                {slot.site ? ` · ${slot.site.name}` : ' (Soon)'}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() =>
              setSelection({
                kind: 'custom',
                label: 'Custom professional package',
                price: 'custom quote',
              })
            }
            className={`min-h-[36px] px-3 py-1.5 rounded-[8px] border-2 text-xs font-bold transition-all ${
              selection?.kind === 'custom'
                ? 'border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)]'
                : 'border-dashed border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-mute)] hover:text-[var(--vq-ink)]'
            }`}
          >
            Custom package
          </button>
        </div>
      </div>

      <BookingFormCard
        selection={selection}
        onResetSelection={() => handleTierPick('budget')}
      />
    </div>
  );
}

export function BookPageClient({ seed }: { seed: number }) {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="py-20 text-center text-sm text-[var(--vq-mute)]">
              Loading booking form...
            </div>
          }
        >
          <BookPageContent seed={seed} />
        </Suspense>
      </main>
      <FooterSection />
    </div>
  );
}
