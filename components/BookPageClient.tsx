'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { FooterSection } from '@/components/FooterSection';
import { BookingFormCard, type PickedSelection } from '@/components/BookingFormCard';
import { ArrowUpRight, Check, Layers3, CalendarDays } from 'lucide-react';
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
    <>
      <section className="relative overflow-hidden border-b border-slate-700/50 bg-[#111c35] text-white">
        <div aria-hidden="true" className="absolute inset-0 opacity-40" style={{ backgroundImage: 'radial-gradient(ellipse at 85% 10%, #385dcc 0%, transparent 50%), linear-gradient(115deg, transparent 55%, #20365d 100%)' }} />
        <div className="relative mx-auto max-w-[1200px] px-4 sm:px-8 py-9 sm:py-14">
          <a href="/samples" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200 hover:text-white">
            Website collection <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">VORQIVA · Demo booking</p>
              <h1 className="mt-2 font-[var(--font-display)] text-3xl sm:text-5xl font-bold leading-tight tracking-[-0.045em]">Book your website demo</h1>
              <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">Choose a website design, reserve a 15-minute walkthrough, and share the details for your tailored preview.</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-200">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-2"><Layers3 className="h-4 w-4 text-blue-300" aria-hidden="true" /> Choose design</span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-2"><CalendarDays className="h-4 w-4 text-blue-300" aria-hidden="true" /> Book demo</span>
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-7 sm:py-10">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
          <section id="tiers" className="space-y-5" aria-labelledby="choose-heading">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--vq-brand)]">Step 01</p>
              <h2 id="choose-heading" className="mt-1 font-[var(--font-display)] text-2xl font-bold tracking-tight">Choose your design</h2>
              <p className="mt-1 text-sm text-[var(--vq-mute)]">Select a package, then pick a website preview.</p>
            </div>
            <div className="space-y-2" aria-label="Website packages">
              {VORQIVA_CONFIG.tierOrder.map((tid) => {
                const t = VORQIVA_CONFIG.tiers[tid];
                const isSel = selection?.kind !== 'custom' && activeTier === tid;
                return (
                  <button key={tid} type="button" aria-pressed={isSel} onClick={() => handleTierPick(tid)}
                    className={`w-full rounded-2xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--vq-brand)] ${isSel ? 'border-[var(--vq-brand)] bg-[var(--vq-soft)]' : 'border-[var(--vq-line)] bg-[var(--vq-card)] hover:border-[var(--vq-brand)]'}`}>
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3">
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${isSel ? 'border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)]' : 'border-[var(--vq-line)]'}`}>{isSel ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}</span>
                        <span className="font-semibold">{t.label}</span>
                      </span>
                      <span className="text-lg font-bold tabular-nums">{formatCurrency(t.salePrice)}</span>
                    </span>
                    <span className="mt-1.5 ml-8 block text-xs leading-relaxed text-[var(--vq-mute)]">{t.summary}</span>
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-base">Available designs</h3>
                  <p className="mt-0.5 text-xs text-[var(--vq-mute)]">{VORQIVA_CONFIG.tiers[activeTier].label} collection</p>
                </div>
                <a href="/samples" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--vq-brand)] hover:underline">Browse all <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></a>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {currentSlots.map((slot) => {
                  const isSel = selection?.kind === 'design' && selection.slotId === slot.slotId;
                  return (
                    <button key={slot.slotId} type="button" aria-pressed={isSel} onClick={() => {
                      const t = VORQIVA_CONFIG.tiers[activeTier];
                      setSelection({ kind: 'design', slotId: slot.slotId, tier: activeTier,
                        designNumber: slot.slotIndex + 1, label: `${t.label} · ${slot.title}`,
                        price: formatCurrency(t.salePrice), regularPrice: formatCurrency(t.regularPrice),
                        savings: calculateSavings(t.regularPrice, t.salePrice), site: slot.site });
                    }} className={`overflow-hidden rounded-xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--vq-brand)] ${isSel ? 'border-[var(--vq-brand)] ring-1 ring-[var(--vq-brand)]' : 'border-[var(--vq-line)] hover:border-[var(--vq-brand)]'}`}>
                      <span className="relative block aspect-[4/3] bg-[var(--vq-bg)]">
                        {slot.site ? <img src={`/sample-thumbnails/${slot.site.id}.jpg`} alt="" loading="lazy" className="h-full w-full object-cover object-top" /> : null}
                        {isSel ? <span className="absolute right-2 top-2 rounded-full bg-[var(--vq-brand)] p-1 text-[var(--vq-brand-ink)]"><Check className="h-3.5 w-3.5" aria-hidden="true" /></span> : null}
                      </span>
                      <span className="block px-2.5 py-2 text-xs font-semibold leading-snug">{slot.site?.name ?? slot.title}</span>
                    </button>
                  );
                })}
              </div>
              <button type="button" aria-pressed={selection?.kind === 'custom'} onClick={() => setSelection({ kind: 'custom', label: 'Custom professional package', price: 'custom quote' })}
                className={`mt-4 w-full rounded-xl border px-3 py-2.5 text-sm font-semibold ${selection?.kind === 'custom' ? 'border-[var(--vq-brand)] bg-[var(--vq-soft)] text-[var(--vq-brand)]' : 'border-[var(--vq-line)] text-[var(--vq-mute)] hover:text-[var(--vq-ink)]'}`}>Request a custom package</button>
            </div>
            <a href="#form" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--vq-brand)] px-4 py-3 text-sm font-semibold text-[var(--vq-brand-ink)] lg:hidden">
              Continue to booking <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </section>
          <div className="min-w-0">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--vq-brand)]">Step 02</p>
            <BookingFormCard selection={selection} onResetSelection={() => handleTierPick('budget')} />
          </div>
        </div>
        <div className="mt-10"><SoldProjectsSection compact /></div>
      </div>
    </>
  );
}

export function BookPageClient({ seed }: { seed: number }) {
  return (
    <div className="min-h-screen bg-[var(--vq-bg)] text-[var(--vq-ink)] flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<div className="py-20 text-center text-sm text-[var(--vq-mute)]">Loading booking form...</div>}>
          <BookPageContent seed={seed} />
        </Suspense>
      </main>
      <FooterSection />
    </div>
  );
}
