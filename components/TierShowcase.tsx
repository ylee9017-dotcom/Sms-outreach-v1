'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Lock,
  Maximize2,
  Phone,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import {
  calculateSavings,
  formatCurrency,
  getSitesForTier,
  resolveSiteSelection,
} from '@/lib/vorqiva-logic';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';
import { BookingWizard } from './BookingWizard';

const MOBILE_SHORT_LABEL: Record<TierId, string> = {
  top: 'Top Tier',
  value: 'Value',
  budget: 'Budget',
};

const DESKTOP_PREVIEW_WIDTH = 1280;
const DESKTOP_PREVIEW_HEIGHT = 720;

function ColorSwatches({
  colors,
  size = 'sm',
}: {
  colors: [string, string, string];
  size?: 'sm' | 'md';
}) {
  const dim = size === 'md' ? 'h-3.5 w-3.5' : 'h-2.5 w-2.5';
  return (
    <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
      {colors.map((hex, i) => (
        <span
          key={i}
          className={`${dim} rounded-full ring-1 ring-[#050816] border border-white/25`}
          style={{ backgroundColor: hex }}
        />
      ))}
    </span>
  );
}

export function TierShowcase() {
  const defaultTier: TierId = VORQIVA_CONFIG.tierOrder[0] ?? 'budget';
  const [activeTier, setActiveTier] = useState<TierId>(defaultTier);
  const [siteIndex, setSiteIndex] = useState<number>(0);
  const [pickedSiteId, setPickedSiteId] = useState<string>(
    getSitesForTier(VORQIVA_CONFIG.sites, defaultTier)[0]?.id ?? '',
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [fullSampleOpen, setFullSampleOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [previewScale, setPreviewScale] = useState<number>(0.28);

  const touchStartXRef = useRef<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tierSites = useMemo(
    () => getSitesForTier(VORQIVA_CONFIG.sites, activeTier),
    [activeTier],
  );

  const currentSite: SampleSite | undefined = tierSites[siteIndex] ?? tierSites[0];
  const activeTierConfig = VORQIVA_CONFIG.tiers[activeTier];

  const pickedSite = useMemo(
    () => VORQIVA_CONFIG.sites.find((s) => s.id === pickedSiteId) ?? currentSite,
    [pickedSiteId, currentSite],
  );

  useEffect(() => {
    trackVorqivaEvent('page_view', {
      initialTier: VORQIVA_CONFIG.tierOrder[0] ?? 'budget',
      path: typeof window !== 'undefined' ? window.location.pathname : '/',
    });
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = previewBoxRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setPreviewScale(width / DESKTOP_PREVIEW_WIDTH);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [currentSite]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (bookingModalOpen) setBookingModalOpen(false);
        else if (fullSampleOpen) setFullSampleOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [bookingModalOpen, fullSampleOpen]);

  function showToast(msg: string) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }

  function handleTierChange(tierId: TierId) {
    setActiveTier(tierId);
    setSiteIndex(0);
    const sites = getSitesForTier(VORQIVA_CONFIG.sites, tierId);
    const firstOpen = sites.find((s) => !s.locked) ?? sites[0];
    if (firstOpen) {
      setPickedSiteId(firstOpen.id);
    }
    const t = VORQIVA_CONFIG.tiers[tierId];
    trackVorqivaEvent('tier_tap', {
      tierId: t.id,
      tierName: t.label,
      salePrice: t.salePrice,
    });
  }

  function selectSiteAt(idx: number, source: 'thumb' | 'arrow' | 'swipe') {
    const result = resolveSiteSelection(tierSites, idx);
    if (!result || !result.site) return;
    setSiteIndex(result.index);
    setPickedSiteId(result.site.id);
    if (result.wasLocked) {
      showToast('That design was just claimed. Moving to the next open sample.');
    }
    trackVorqivaEvent('site_pick', {
      tierId: activeTier,
      siteId: result.site.id,
      siteName: result.site.name,
      siteUrl: result.site.url,
      action: source,
    });
  }

  function handleOpenBookModal() {
    if (!currentSite) return;
    if (currentSite.locked) {
      selectSiteAt(siteIndex + 1, 'arrow');
      return;
    }
    setPickedSiteId(currentSite.id);
    setFullSampleOpen(false);
    setBookingModalOpen(true);
    trackVorqivaEvent('site_pick', {
      tierId: activeTier,
      siteId: currentSite.id,
      siteName: currentSite.name,
      siteUrl: currentSite.url,
      action: 'pick_button',
    });
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 42) return;
    if (deltaX < 0) {
      selectSiteAt(siteIndex + 1, 'swipe');
    } else {
      selectSiteAt(siteIndex - 1, 'swipe');
    }
  }

  return (
    <>
      <div id="showcase-container" className="mx-auto max-w-[1320px] px-3 sm:px-8 py-5 sm:py-8 space-y-4 sm:space-y-6">
        {/* Toast */}
        <AnimatePresence>
          {toastMessage ? (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              role="status"
              className="fixed top-16 left-1/2 -translate-x-1/2 z-50 rounded-[7px] bg-[#22103a] border border-[#a489ff] px-4 py-2 text-xs text-[#e5dbff] shadow-xl"
            >
              {toastMessage}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Section 1: Pick Package */}
        <section id="tiers" aria-label="Step 1: Pick your package">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-2 sm:mb-3">
            <h2 className="text-base sm:text-xl font-bold font-[var(--font-display)] tracking-tight text-white flex items-center gap-2">
              <span>1. Pick your package</span>
            </h2>
            <p className="text-[11px] sm:text-xs text-[#91e4ff] font-medium truncate">
              {activeTierConfig.carePlan}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Website packages"
            className="grid grid-cols-3 gap-1.5 sm:gap-4"
          >
            {VORQIVA_CONFIG.tierOrder.map((tierId) => {
              const tier = VORQIVA_CONFIG.tiers[tierId];
              const isSelected = activeTier === tierId;
              const savings = calculateSavings(tier.regularPrice, tier.salePrice);
              const desktopLabel = tier.label;
              const mobileLabel = MOBILE_SHORT_LABEL[tierId] ?? tier.label;

              return (
                <button
                  key={tierId}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTierChange(tierId)}
                  className={`text-left rounded-[9px] sm:rounded-[12px] p-2.5 sm:p-5 transition-all duration-150 relative cursor-pointer border ${
                    isSelected
                      ? 'border-[#395adc] bg-gradient-to-b from-[#131d45] via-[#0b1230] to-[#070b1a] shadow-[0_0_0_1px_#395adc,0_8px_24px_rgba(57,90,220,0.28)]'
                      : 'border-white/[0.08] bg-[#070b1a] hover:border-white/[0.18]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1 sm:mb-2">
                    <span className="text-[11px] sm:text-sm font-semibold text-white truncate">
                      <span className="hidden sm:inline">{desktopLabel}</span>
                      <span className="sm:hidden">{mobileLabel}</span>
                    </span>
                    <span
                      className={`text-[9px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-[4px] self-start sm:self-auto tabular-nums whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#395adc]/35 text-[#91e4ff] border border-[#395adc]/60'
                          : 'bg-white/[0.04] text-[#8c9ab3]'
                      }`}
                    >
                      Save ${savings}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-1 sm:gap-2 mb-1 sm:mb-2">
                    <span className="text-base sm:text-2xl font-bold tracking-tight text-white tabular-nums">
                      {formatCurrency(tier.salePrice)}
                    </span>
                    <span className="text-[10px] sm:text-xs text-[#677797] line-through tabular-nums">
                      {formatCurrency(tier.regularPrice)}
                    </span>
                  </div>

                  <p className="text-[10px] sm:text-[11px] text-[#8c9ab3] leading-snug line-clamp-2 hidden sm:block">
                    {tier.carePlan}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Compact Design Switcher & Live Preview */}
        <section id="samples" aria-label="Step 2: Choose your design sample">
          {/* Zero-waste switcher bar */}
          <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
            <div
              role="tablist"
              aria-label={`${activeTierConfig.label} design samples`}
              className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0"
            >
              {tierSites.map((site, idx) => {
                const isSelected = idx === siteIndex;
                return (
                  <button
                    key={site.id}
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => selectSiteAt(idx, 'thumb')}
                    className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-[7px] text-xs font-medium whitespace-nowrap transition-all border shrink-0 cursor-pointer ${
                      isSelected
                        ? 'border-[#00e5ff] bg-white/[0.08] text-white shadow-[0_0_12px_rgba(0,229,255,0.22)]'
                        : 'border-white/[0.08] bg-white/[0.02] text-[#8c9ab3] hover:text-white hover:border-white/[0.18]'
                    }`}
                  >
                    <ColorSwatches colors={site.colors} />
                    <span className="truncate max-w-[130px] sm:max-w-none">{site.name}</span>
                    {isSelected ? (
                      <span className="text-[10px] text-[#00e5ff] font-semibold hidden sm:inline">
                        Active
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Compact Arrows */}
            <div className="flex items-center gap-1 shrink-0 bg-[#070b1a] border border-white/[0.08] rounded-[7px] p-0.5">
              <button
                type="button"
                onClick={() => selectSiteAt(siteIndex - 1, 'arrow')}
                aria-label="Previous sample website"
                className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-[5px] text-[#cbd5f0] hover:text-white hover:bg-white/[0.06] active:scale-95 transition-all"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] font-mono text-[#8c9ab3] px-1.5 tabular-nums">
                {siteIndex + 1}/{tierSites.length}
              </span>
              <button
                type="button"
                onClick={() => selectSiteAt(siteIndex + 1, 'arrow')}
                aria-label="Next sample website"
                className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-[5px] text-[#cbd5f0] hover:text-white hover:bg-white/[0.06] active:scale-95 transition-all"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Desktop Preview Card */}
          {currentSite ? (
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="rounded-[10px] sm:rounded-[12px] border border-white/[0.08] bg-[#070c1a] overflow-hidden shadow-2xl"
            >
              {/* Minimal browser frame tab */}
              <div className="px-3 sm:px-4 py-2 border-b border-white/[0.06] bg-[#050816] flex items-center justify-between gap-2 text-xs text-[#8c9ab3]">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-[#ff5f56]" />
                    <span className="h-2 w-2 rounded-full bg-[#ffbd2e]" />
                    <span className="h-2 w-2 rounded-full bg-[#27c93f]" />
                  </span>
                  <span className="truncate text-[11px] text-[#9ca5ba] font-mono">
                    {activeTierConfig.label} · {currentSite.name}
                  </span>
                </div>
                <a
                  href={currentSite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-[#00e5ff] hover:underline shrink-0 whitespace-nowrap"
                >
                  <span>Open live</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              </div>

              {/* Viewport Frame Box */}
              <div
                ref={previewBoxRef}
                className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[500px] overflow-hidden bg-white select-none"
              >
                {currentSite.iframeBlocked ? (
                  <div className="absolute inset-0 bg-[#090d22] flex flex-col items-center justify-center p-6 text-center text-white">
                    <ColorSwatches colors={currentSite.colors} size="md" />
                    <h3 className="text-base sm:text-lg font-bold text-white mt-2">
                      {currentSite.name}
                    </h3>
                    <p className="text-xs text-[#8c9ab3] max-w-sm mt-1">
                      {currentSite.tagline}
                    </p>
                    <a
                      href={currentSite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vorqiva-primary-btn mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-[7px] text-xs font-semibold"
                    >
                      <span>See full sample</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden bg-white"
                      style={{
                        width: `${DESKTOP_PREVIEW_WIDTH}px`,
                        height: `${DESKTOP_PREVIEW_HEIGHT}px`,
                        transform: `scale(${previewScale})`,
                      }}
                    >
                      <iframe
                        key={currentSite.id}
                        src={currentSite.url}
                        title={`${currentSite.name} desktop top preview`}
                        tabIndex={-1}
                        scrolling="no"
                        className="w-full h-full border-0 pointer-events-none"
                        loading="lazy"
                      />
                    </div>

                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050816]/80 via-[#050816]/25 to-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setFullSampleOpen(true)}
                      aria-label={`See full sample of ${currentSite.name}`}
                      className="absolute inset-0 w-full h-full flex items-end justify-end p-3 sm:p-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#00e5ff]"
                    >
                      <span className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-[7px] bg-[#090c1e]/95 text-[#e6edff] border border-[#4d6694]/55 shadow-lg text-xs sm:text-sm font-semibold hover:border-[#00e5ff] active:scale-[0.98] transition-all">
                        <Maximize2 className="h-4 w-4 text-[#00e5ff]" aria-hidden="true" />
                        <span>See full sample</span>
                      </span>
                    </button>
                  </>
                )}
              </div>

              {/* Sample Details & Action Bar */}
              <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#090c1e]/90 border-t border-white/[0.07]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ColorSwatches colors={currentSite.colors} size="md" />
                  <div className="min-w-0">
                    <h3 className="font-[var(--font-display)] text-sm sm:text-base font-bold text-white truncate">
                      {currentSite.name}
                    </h3>
                    <p className="text-xs text-[#9ca5ba] truncate">
                      {activeTierConfig.label} · <strong className="text-white">{formatCurrency(activeTierConfig.salePrice)}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/book?tier=${activeTier}&sample=${currentSite.id}`}
                    className="vorqiva-primary-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:translate-y-[1px] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
                  >
                    <span>Book Free Demo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {/* Full Interactive Sample Overlay Modal */}
      {fullSampleOpen && currentSite ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${currentSite.name} full sample preview`}
          className="fixed inset-0 z-50 flex flex-col bg-[#050816] text-white"
        >
          <div className="h-14 px-4 bg-[#090c1e] border-b border-white/[0.08] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setFullSampleOpen(false)}
                aria-label="Close full sample preview"
                className="inline-flex items-center justify-center w-10 h-10 rounded-[7px] bg-white/[0.06] border border-white/[0.08] text-white hover:bg-white/[0.12] active:scale-95 transition-all shrink-0"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <ColorSwatches colors={currentSite.colors} />
                <div className="min-w-0">
                  <p className="text-sm font-bold font-[var(--font-display)] truncate">
                    {currentSite.name}
                  </p>
                  <p className="text-[11px] text-[#9ca5ba] truncate">
                    {activeTierConfig.label} · Live Interactive Preview
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={currentSite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[5px] bg-white/[0.03] border border-[#495777] text-xs font-medium text-white hover:bg-[#4057e7]/15 whitespace-nowrap"
              >
                <span>New tab</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href={`/book?tier=${activeTier}&sample=${currentSite.id}`}
                className="vorqiva-primary-btn inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-[7px] text-white text-xs font-semibold active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <span>Book This Design</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex-1 w-full h-[calc(100vh-3.5rem)] bg-white">
            <iframe
              src={currentSite.url}
              title={`${currentSite.name} full sample live`}
              className="w-full h-full border-0"
            />
          </div>
        </div>
      ) : null}

      {/* Book Free Demo Modal using Multi-Step BookingWizard */}
      {bookingModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookingModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050816]/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
        >
          <div className="relative w-full sm:max-w-xl my-auto">
            <div className="absolute top-4 right-4 z-10">
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                aria-label="Close booking form"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.08] text-white hover:bg-white/[0.18] transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <BookingWizard
              isModal={true}
              initialTier={pickedSite?.tier ?? activeTier}
              initialSiteId={pickedSite?.id}
              onClose={() => setBookingModalOpen(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Mobile-First Sticky Bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#050816]/95 backdrop-blur-xl text-white px-3 sm:px-4 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-[1320px] grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-2 sm:gap-3">
          <a
            href={VORQIVA_CONFIG.phoneHref}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 sm:px-4 py-2 rounded-[7px] bg-[#112c29] border border-[#429686] text-[#8ee5c7] text-xs sm:text-sm font-semibold hover:bg-[#163935] active:translate-y-[1px] active:scale-[0.98] transition-all whitespace-nowrap min-w-0"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              <span className="hidden sm:inline">Tap to call · </span>
              {VORQIVA_CONFIG.phoneDisplay}
            </span>
          </a>

          <Link
            href={`/book?tier=${activeTier}&sample=${currentSite?.id ?? ''}`}
            className="vorqiva-primary-btn inline-flex items-center justify-center min-h-[44px] px-3 sm:px-5 py-2 rounded-[7px] text-xs sm:text-sm font-semibold text-white active:scale-[0.98] transition-all whitespace-nowrap"
          >
            Book Free Demo
          </Link>
        </div>
      </div>
    </>
  );
}
