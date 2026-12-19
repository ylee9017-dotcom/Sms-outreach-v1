'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Lock, X } from 'lucide-react';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import { buildTierDesignSlots, calculateSavings, formatCurrency } from '@/lib/vorqiva-logic';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';
import { BookingFormCard, type PickedSelection } from './BookingFormCard';

const THUMB_DESKTOP_WIDTH = 1280;
const THUMB_DESKTOP_HEIGHT = 960;

const SAMPLE_ICON_PATHS: Record<string, string> = {
  'brooklyn-roadside': '/assets/images/favicon.svg',
  'apex-towing': '/assets/favicon.svg',
  'ironhook-towing': '/logo.svg',
};

function SiteFavicon({ site }: { site: SampleSite }) {
  const [failed, setFailed] = useState(false);
  const inlineIcons: Record<string, string> = {
    'apex-recovery-alpha': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#111827"/><path d="M10 39h44v7H10zM15 26h16l9 13H15z" fill="#F97316"/><path d="M19 30h9l5 7H19z" fill="#fff"/><circle cx="19" cy="47" r="5" fill="#fff"/><circle cx="45" cy="47" r="5" fill="#fff"/></svg>',
    'miller-towing-roadside': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#07142A"/><path d="M6 21h20l-2-5H12l-2-4H6v9z" fill="#FF5B14"/><circle cx="11" cy="23" r="2.5" fill="#fff"/><circle cx="22" cy="23" r="2.5" fill="#fff"/></svg>',
  };
  const src = inlineIcons[site.id]
    ? `data:image/svg+xml,${encodeURIComponent(inlineIcons[site.id])}`
    : new URL(SAMPLE_ICON_PATHS[site.id] || '/icon.svg', site.url).href;
  return (
    <span
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-[5px] border border-[var(--vq-line)] bg-white"
      aria-label={`${site.name} favicon`}
    >
      {!failed ? (
        <img src={src} alt="" className="h-4 w-4 object-contain" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="text-[10px] font-extrabold" style={{ color: site.colors[0] }}>
          {site.name.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function ThumbnailLivePreview({
  site,
  onOpenPreview,
}: {
  site: SampleSite;
  onOpenPreview: () => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.14);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  useEffect(() => {
    if (site.iframeBlocked) return;
    const el = boxRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / THUMB_DESKTOP_WIDTH);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [site.id, site.iframeBlocked]);

  return (
    <div
      ref={boxRef}
      className="relative aspect-[4/3] rounded-[9px] overflow-hidden border border-[var(--vq-line)] bg-white select-none"
    >
      {site.thumbnailUrl && !thumbnailFailed ? (
        <img
          src={site.thumbnailUrl}
          alt={`${site.name} website thumbnail`}
          className="absolute inset-0 h-full w-full object-cover object-top"
          loading="lazy"
          onError={() => setThumbnailFailed(true)}
        />
      ) : site.iframeBlocked || (site.thumbnailUrl && thumbnailFailed) ? (
        <div
          className="absolute inset-0 p-2.5 flex flex-col justify-between text-left"
          style={{
            background: `linear-gradient(145deg, ${site.colors[0]} 0%, ${site.colors[0]} 75%, ${site.colors[1]}22 100%)`,
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className="h-1.5 w-8 rounded-full opacity-90"
              style={{ backgroundColor: site.colors[1] }}
            />
            <span className="flex items-center gap-0.5">
              {site.colors.map((hex, i) => (
                <span
                  key={i}
                  className="h-2 w-2 rounded-full border border-white/30"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          </div>
          <div className="space-y-1">
            <div className="h-2 w-4/5 rounded-[2px] bg-white/90" />
            <div className="h-1.5 w-3/5 rounded-[2px] bg-white/45" />
            <div
              className="mt-1.5 inline-block h-3.5 w-14 rounded-[3px]"
              style={{ backgroundColor: site.colors[1] }}
            />
          </div>
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden bg-white"
          style={{
            width: `${THUMB_DESKTOP_WIDTH}px`,
            height: `${THUMB_DESKTOP_HEIGHT}px`,
            transform: `scale(${scale})`,
          }}
        >
          <iframe
            src={site.url}
            title={`${site.name} thumbnail preview`}
            tabIndex={-1}
            scrolling="no"
            className="w-full h-full border-0 pointer-events-none"
            loading="lazy"
          />
        </div>
      )}

      <button
        type="button"
        onClick={onOpenPreview}
        aria-label={`Preview ${site.name}`}
        className="absolute inset-0 w-full h-full cursor-pointer bg-black/0 hover:bg-black/10 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--vq-brand)]"
      />
    </div>
  );
}

interface DesignTierPickerProps {
  initialTier?: TierId;
  initialSiteId?: string;
  filterTier?: TierId;
  showInlineForm?: boolean;
  seed?: number;
}

function resolveInitialPickerSelection(
  initialTier?: TierId,
  initialSiteId?: string,
  seed = 1337,
): PickedSelection | null {
  if (!initialSiteId && !initialTier) return null;
  const tierToMatch: TierId = initialTier ?? 'budget';
  const tierIndex = Math.max(0, VORQIVA_CONFIG.tierOrder.indexOf(tierToMatch));
  const slots = buildTierDesignSlots(VORQIVA_CONFIG.sites, tierToMatch, tierIndex, 5, 3, seed);
  const matched = initialSiteId
    ? slots.find((s) => s.site?.id === initialSiteId && !s.locked)
    : slots.find((s) => !s.locked);
  if (!matched) return null;
  const t = VORQIVA_CONFIG.tiers[tierToMatch];
  return {
    kind: 'design',
    slotId: matched.slotId,
    tier: tierToMatch,
    designNumber: matched.slotIndex + 1,
    label: `${t.label} · ${matched.title}`,
    price: formatCurrency(t.salePrice),
    regularPrice: formatCurrency(t.regularPrice),
    savings: calculateSavings(t.regularPrice, t.salePrice),
    site: matched.site,
  };
}

export function DesignTierPicker({
  initialTier,
  initialSiteId,
  filterTier,
  showInlineForm = true,
  seed = 1337,
}: DesignTierPickerProps) {
  const [selection, setSelection] = useState<PickedSelection | null>(() =>
    resolveInitialPickerSelection(initialTier, initialSiteId, seed),
  );
  const [previewSite, setPreviewSite] = useState<{
    site: SampleSite;
    tier: TierId;
    slotId: string;
    designNumber: number;
  } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewSite) setPreviewSite(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewSite]);

  function handleSelectDesign(
    tierId: TierId,
    slotId: string,
    slotIndex: number,
    site: SampleSite | null,
  ) {
    const t = VORQIVA_CONFIG.tiers[tierId];
    setSelection({
      kind: 'design',
      slotId,
      tier: tierId,
      designNumber: slotIndex + 1,
      label: `${t.label} · Design ${slotIndex + 1}`,
      price: formatCurrency(t.salePrice),
      regularPrice: formatCurrency(t.regularPrice),
      savings: calculateSavings(t.regularPrice, t.salePrice),
      site,
    });
    trackVorqivaEvent('site_pick', {
      tierId,
      siteId: site?.id ?? slotId,
      siteName: site?.name ?? `Design ${slotIndex + 1}`,
      siteUrl: site?.url ?? '',
      action: 'select_card',
    });
  }

  function handleSelectCustom() {
    setSelection({
      kind: 'custom',
      label: 'Custom professional package',
      price: 'custom quote',
    });
    const el = document.getElementById('form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function scrollToForm() {
    const el = document.getElementById('form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  const visibleTiers = filterTier
    ? VORQIVA_CONFIG.tierOrder.filter((id) => id === filterTier)
    : VORQIVA_CONFIG.tierOrder;

  return (
    <>
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 py-4 space-y-8">
        {/* All Tiers Stacked Cleanly */}
        <div id="tiers" className="space-y-8">
          {visibleTiers.map((tierId) => {
            const tier = VORQIVA_CONFIG.tiers[tierId];
            const tierIndex = VORQIVA_CONFIG.tierOrder.indexOf(tierId);
            const slots = buildTierDesignSlots(VORQIVA_CONFIG.sites, tierId, tierIndex, 5, 3, seed);
            const openCount = slots.filter((s) => !s.locked).length;

            return (
              <section key={tierId} aria-labelledby={`tier-heading-${tierId}`} className="space-y-2.5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id={`tier-heading-${tierId}`}
                      className="font-[var(--font-display)] text-xl sm:text-[22px] font-extrabold text-[var(--vq-ink)]"
                    >
                      {tier.label}
                    </h2>
                    <p className="text-sm text-[var(--vq-mute)] mt-0.5">{tier.summary}</p>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-2 shrink-0">
                    <span className="font-[var(--font-display)] text-2xl sm:text-[28px] font-extrabold leading-none text-[var(--vq-brand)] tabular-nums">
                      {formatCurrency(tier.salePrice)}
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-[var(--vq-lock)] line-through tabular-nums">
                      {formatCurrency(tier.regularPrice)}
                    </span>
                    <span className="text-xs font-bold text-[var(--vq-ok)] tabular-nums">
                      Christmas Discount · Save ${calculateSavings(tier.regularPrice, tier.salePrice)}
                    </span>
                  </div>
                </div>

                <p className="text-[13px] text-[var(--vq-mute)] tabular-nums">
                  {openCount} of {slots.length} designs open
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {slots.map((slot) => {
                    const isSelected =
                      selection?.kind === 'design' && selection.slotId === slot.slotId;

                    const gradientStyle = slot.site
                      ? {
                          background: `linear-gradient(135deg, ${slot.site.colors[0]} 0%, ${slot.site.colors[1]} 100%)`,
                        }
                      : {
                          background: `linear-gradient(135deg, hsl(${slot.hue} 70% 55%), hsl(${
                            (slot.hue + 45) % 360
                          } 70% 38%))`,
                        };

                    return (
                      <div
                        key={slot.slotId}
                        className={`rounded-[14px] bg-[var(--vq-card)] p-2.5 flex flex-col gap-2 transition-all border-2 ${
                          isSelected
                            ? 'border-[var(--vq-brand)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--vq-brand)_22%,transparent)]'
                            : 'border-[var(--vq-line)]'
                        }`}
                      >
                        {/* Thumbnail: Live Site Preview for Open Designs, Wireframe Lock for Booked */}
                        {!slot.locked && slot.site ? (
                          <ThumbnailLivePreview
                            site={slot.site}
                            onOpenPreview={() =>
                              setPreviewSite({
                                site: slot.site!,
                                tier: tierId,
                                slotId: slot.slotId,
                                designNumber: slot.slotIndex + 1,
                              })
                            }
                          />
                        ) : (
                          <div
                            className={`relative aspect-[4/3] rounded-[9px] overflow-hidden ${
                              slot.locked ? 'grayscale blur-[1px] opacity-60' : ''
                            }`}
                            style={gradientStyle}
                          >
                            <div
                              aria-hidden="true"
                              className="absolute left-[10%] top-[14%] w-[55%] h-[10%] rounded-[4px] bg-white/85"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute left-[10%] top-[32%] w-[80%] h-[46%] rounded-[6px] bg-white/25"
                            />
                            {slot.locked ? (
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                <Lock className="h-6 w-6 text-white drop-shadow" aria-hidden="true" />
                              </div>
                            ) : null}
                          </div>
                        )}

                        {/* Title + Clean Unboxed Status */}
                        <div className="flex items-center justify-between gap-2 text-sm font-semibold px-0.5">
                          <span className="flex min-w-0 items-center gap-1.5 text-[var(--vq-ink)] truncate">
                            {slot.site ? <SiteFavicon site={slot.site} /> : null}
                            <span className="truncate">{slot.title}</span>
                          </span>
                          <span
                            className={`text-[11px] font-bold shrink-0 ${
                              slot.locked ? 'text-[var(--vq-lock)]' : 'text-[var(--vq-ok)]'
                            }`}
                          >
                            {slot.locked ? 'Booked' : 'Open'}
                          </span>
                        </div>

                        {/* Buttons */}
                        {slot.locked ? (
                          <button
                            type="button"
                            disabled
                            className="w-full min-h-[38px] px-2.5 py-2 rounded-[10px] border-2 border-[var(--vq-line)] text-[var(--vq-lock)] text-xs sm:text-sm font-bold cursor-not-allowed"
                          >
                            Booked
                          </button>
                        ) : (
                          <div className="flex gap-1.5">
                            {slot.site ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewSite({
                                    site: slot.site!,
                                    tier: tierId,
                                    slotId: slot.slotId,
                                    designNumber: slot.slotIndex + 1,
                                  })
                                }
                                className="flex-1 min-w-0 min-h-[38px] px-1.5 py-2 rounded-[10px] border-2 border-[var(--vq-brand)] text-[var(--vq-brand)] text-xs font-bold hover:bg-[var(--vq-soft)] transition-colors whitespace-nowrap"
                              >
                                Preview
                              </button>
                            ) : (
                              <span className="flex-1 min-w-0 min-h-[38px] inline-flex items-center justify-center px-1.5 py-2 rounded-[10px] border-2 border-[var(--vq-line)] text-[var(--vq-lock)] text-xs font-bold cursor-not-allowed whitespace-nowrap">
                                Soon
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleSelectDesign(tierId, slot.slotId, slot.slotIndex, slot.site)
                              }
                              className="flex-1 min-w-0 min-h-[38px] px-1.5 py-2 rounded-[10px] border-2 border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs font-bold hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap"
                            >
                              {isSelected ? 'Picked' : 'Select'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Custom Package Card */}
        <section className="rounded-[14px] border-2 border-dashed border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-[var(--font-display)] text-lg sm:text-[19px] font-extrabold text-[var(--vq-ink)]">
              Need something different?
            </h2>
            <p className="text-sm text-[var(--vq-mute)] mt-0.5">
              We also build custom professional business website packages.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSelectCustom}
            className="min-h-[42px] px-4 py-2.5 rounded-[10px] border-2 border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            Ask for a custom package
          </button>
        </section>

        {/* Transparency Note */}
        <p className="rounded-[10px] bg-[var(--vq-soft)] px-3.5 py-3 text-[13px] text-[var(--vq-mute)] leading-relaxed">
          Previews use generic info (Your Business Name, 1234567890). Your real name, phone and
          details go into your final website. Our designs are made fresh, and we never sell the same
          design twice.
        </p>

        {/* Inline Booking Form */}
        {showInlineForm ? (
          <BookingFormCard
            selection={selection}
            onResetSelection={() => setSelection(null)}
          />
        ) : null}
      </div>

      {/* Live Preview Modal */}
      {previewSite ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${previewSite.site.name} live preview`}
          className="fixed inset-0 z-50 flex flex-col bg-[var(--vq-card)] text-[var(--vq-ink)]"
        >
          <div className="h-14 px-4 border-b border-[var(--vq-line)] flex items-center justify-between gap-3 bg-[var(--vq-card)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setPreviewSite(null)}
                aria-label="Close preview"
                className="inline-flex items-center justify-center w-9 h-9 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {VORQIVA_CONFIG.tiers[previewSite.tier].label} · Design {previewSite.designNumber}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--vq-mute)] truncate">
                  <SiteFavicon site={previewSite.site} />
                  <span className="truncate">{previewSite.site.name}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={previewSite.site.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[8px] border border-[var(--vq-line)] text-xs font-semibold text-[var(--vq-ink)] hover:bg-[var(--vq-bg)] whitespace-nowrap"
              >
                <span>Open live</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  handleSelectDesign(
                    previewSite.tier,
                    previewSite.slotId,
                    previewSite.designNumber - 1,
                    previewSite.site,
                  );
                  setPreviewSite(null);
                  scrollToForm();
                }}
                className="min-h-[38px] px-4 py-1.5 rounded-[8px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs font-bold whitespace-nowrap"
              >
                Select this design
              </button>
            </div>
          </div>

          <div className="flex-1 w-full bg-white relative">
            {previewSite.site.iframeBlocked ? (
              <div className="absolute inset-0 overflow-hidden bg-[#101D27]">
                {previewSite.site.thumbnailUrl ? (
                  <img
                    src={previewSite.site.thumbnailUrl}
                    alt={`${previewSite.site.name} full-page website screenshot`}
                    className="absolute inset-0 h-full w-full object-contain object-top"
                    loading="eager"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                  />
                ) : null}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101D27] via-[#101D27]/95 to-transparent px-5 pb-5 pt-20 sm:px-7 sm:pb-7">
                  <p className="font-[var(--font-display)] text-xl font-bold text-white">
                    {previewSite.site.name}
                  </p>
                  <p className="mt-1.5 text-sm text-white/75 max-w-md">
                    {previewSite.site.tagline}
                  </p>
                  <a
                    href={previewSite.site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold"
                  >
                    <span>Open interactive website</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <iframe
                src={previewSite.site.url}
                title={`${previewSite.site.name} live preview`}
                className="w-full h-full border-0"
              />
            )}
          </div>
        </div>
      ) : null}

      {/* Sticky Bottom Selection Bar */}
      {selection ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--vq-line)] bg-[var(--vq-card)] px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
          <div className="mx-auto max-w-[1040px] flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-semibold text-[var(--vq-ink)] truncate">
              {selection.label} ({selection.price})
              {selection.kind === 'design' && selection.regularPrice ? (
                <span className="ml-1.5 text-xs font-normal text-[var(--vq-lock)] line-through tabular-nums">
                  {selection.regularPrice}
                </span>
              ) : null}
            </span>
            <button
              type="button"
              onClick={scrollToForm}
              className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
            >
              Continue
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
