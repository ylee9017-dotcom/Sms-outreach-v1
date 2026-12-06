'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Lock,
  Maximize2,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import {
  buildClaimPayload,
  calculateSavings,
  formatCurrency,
  formatPhoneNumber,
  getSitesForTier,
  isValidUSPhone,
  resolveSiteSelection,
} from '@/lib/vorqiva-logic';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';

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

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [newsletter, setNewsletter] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const formStartedRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);
  const previewBoxRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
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
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [currentSite?.id]);

  useEffect(() => {
    if (!fullSampleOpen && !bookingModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (bookingModalOpen) setBookingModalOpen(false);
        else setFullSampleOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullSampleOpen, bookingModalOpen]);

  function showToast(msg: string) {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3800);
  }

  function handleTierChange(nextTier: TierId) {
    setActiveTier(nextTier);
    const nextSites = getSitesForTier(VORQIVA_CONFIG.sites, nextTier);
    const resolved = resolveSiteSelection(nextSites, 0);
    const safeIdx = resolved.index >= 0 ? resolved.index : 0;
    setSiteIndex(safeIdx);
    if (resolved.site) {
      setPickedSiteId(resolved.site.id);
    }
    const tierCfg = VORQIVA_CONFIG.tiers[nextTier];
    trackVorqivaEvent('tier_tap', {
      tierId: nextTier,
      tierName: tierCfg.label,
      salePrice: tierCfg.salePrice,
    });
  }

  function selectSiteAt(requestedIdx: number, source: 'arrow' | 'thumb' | 'swipe') {
    const resolved = resolveSiteSelection(tierSites, requestedIdx);
    if (resolved.wasLocked) {
      showToast('That design was just claimed. Showing the next open design.');
    }
    if (resolved.index >= 0 && resolved.site) {
      setSiteIndex(resolved.index);
      setPickedSiteId(resolved.site.id);
      trackVorqivaEvent('site_pick', {
        tierId: activeTier,
        siteId: resolved.site.id,
        siteName: resolved.site.name,
        siteUrl: resolved.site.url,
        action: source,
      });
    }
  }

  function handleOpenBookModal() {
    if (!currentSite) return;
    if (currentSite.locked) {
      selectSiteAt(siteIndex + 1, 'arrow');
      return;
    }
    setPickedSiteId(currentSite.id);
    setSubmittedName(null);
    setFormError(null);
    setFullSampleOpen(false);
    setBookingModalOpen(true);
    trackVorqivaEvent('site_pick', {
      tierId: activeTier,
      siteId: currentSite.id,
      siteName: currentSite.name,
      siteUrl: currentSite.url,
      action: 'pick_button',
    });
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 100);
  }

  function handleFormStart() {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackVorqivaEvent('form_start', {
      tierId: pickedSite?.tier ?? activeTier,
      siteId: pickedSite?.id ?? '',
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setFormError('Please enter your name so we know who to send the preview to.');
      return;
    }
    if (!isValidUSPhone(phone)) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!pickedSite) {
      setFormError('Please pick a sample website first.');
      return;
    }

    const chosenTierCfg = VORQIVA_CONFIG.tiers[pickedSite.tier];
    const payload = buildClaimPayload({
      name: trimmedName,
      phone,
      tier: chosenTierCfg,
      site: pickedSite,
      newsletter,
    });

    setIsSubmitting(true);
    try {
      if (VORQIVA_CONFIG.webhookEndpoint) {
        const res = await fetch(VORQIVA_CONFIG.webhookEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not submit your request. Please call us directly.');
        }
      }

      if (VORQIVA_CONFIG.smsConfirmationEndpoint) {
        fetch(VORQIVA_CONFIG.smsConfirmationEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: payload.phone,
            name: payload.name,
            siteName: pickedSite.name,
          }),
        }).catch(() => {});
      }

      trackVorqivaEvent('form_submit', {
        tier: payload.tier,
        site: payload.site,
        hasNewsletter: payload.newsletter,
      });

      setSubmittedName(payload.name);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please call us directly.',
      );
    } finally {
      setIsSubmitting(false);
    }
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
      <div
        className="bg-[#070a19] border-t border-white/[0.03] border-b border-white/[0.03]"
        style={{
          backgroundImage: 'radial-gradient(ellipse at 50% 45%, rgba(33, 23, 92, 0.14), transparent 65%)',
        }}
      >
        <section
          id="tiers"
          className="mx-auto w-full max-w-[1320px] min-w-0 px-4 sm:px-8 pt-5 sm:pt-12 pb-1.5 sm:pb-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4 mb-2.5 sm:mb-4">
            <h2 className="font-[var(--font-display)] text-lg sm:text-3xl font-bold tracking-[-0.03em] text-white">
              1. Pick your package
            </h2>
            <p className="hidden md:block text-sm font-medium text-[#91e4ff]">
              {activeTierConfig.carePlan}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Website packages"
            className="grid grid-cols-3 gap-2 sm:gap-4"
          >
            {VORQIVA_CONFIG.tierOrder.map((tierId) => {
              const tier = VORQIVA_CONFIG.tiers[tierId];
              const savings = calculateSavings(tier.regularPrice, tier.salePrice);
              const isSelected = activeTier === tierId;

              return (
                <button
                  key={tierId}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleTierChange(tierId)}
                  style={
                    isSelected
                      ? {
                          backgroundImage:
                            'radial-gradient(ellipse at top right, rgba(50, 38, 114, 0.44), transparent 70%)',
                        }
                      : undefined
                  }
                  className={`relative overflow-hidden text-left rounded-[11px] p-2.5 sm:p-5 min-h-[76px] md:min-h-[120px] border transition-all duration-150 active:translate-y-[1px] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff] ${
                    isSelected
                      ? 'bg-[#10152b] text-white border-[#7463ef] shadow-[0_0_35px_rgba(99,67,226,0.16),inset_0_1px_0_rgba(158,142,249,0.33)]'
                      : 'bg-gradient-to-br from-[#13172c]/55 to-[#090c1e] text-[#e6edff] border-[#4f587b]/35 hover:border-[#636798]/65'
                  }`}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-[22%] right-[22%] h-[2px] bg-gradient-to-r from-transparent via-[#c3b7ff] to-transparent shadow-[0_0_20px_#9b7bff]"
                    />
                  ) : null}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3">
                    <span className="text-xs sm:text-base font-bold font-[var(--font-display)] whitespace-nowrap truncate">
                      <span className="sm:hidden">{MOBILE_SHORT_LABEL[tierId]}</span>
                      <span className="hidden sm:inline">{tier.label}</span>
                    </span>
                    <span
                      className={`inline-flex self-start items-center px-1.5 sm:px-2.5 py-0.5 rounded-[5px] text-[10px] sm:text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 border ${
                        isSelected
                          ? 'bg-[#7856d0]/20 border-[#a489ff]/35 text-[#d1c0ff]'
                          : 'bg-white/[0.04] border-[#77839f]/25 text-[#9ca5ba]'
                      }`}
                    >
                      Save ${savings}
                    </span>
                  </div>

                  <div className="mt-1.5 sm:mt-3 flex flex-wrap items-baseline gap-x-1.5 sm:gap-x-2.5 tabular-nums">
                    <span className="font-[var(--font-display)] text-lg sm:text-3xl font-bold tracking-[-0.045em] text-white">
                      {formatCurrency(tier.salePrice)}
                    </span>
                    <span
                      className={`text-[11px] sm:text-sm line-through ${
                        isSelected ? 'text-[#a3b1d1]' : 'text-[#7784a3]'
                      }`}
                    >
                      {formatCurrency(tier.regularPrice)}
                    </span>
                  </div>

                  <p
                    className={`hidden md:block mt-2 text-xs leading-snug ${
                      isSelected ? 'text-[#cbd5f0]' : 'text-[#939cb1]'
                    }`}
                  >
                    {tier.carePlan}
                  </p>
                </button>
              );
            })}
          </div>

          <p className="md:hidden mt-1.5 text-[11px] font-medium leading-snug text-[#91e4ff] truncate">
            {activeTierConfig.label}: {activeTierConfig.carePlan}
          </p>
        </section>

        <section
          id="samples"
          className="mx-auto w-full max-w-[1320px] min-w-0 px-4 sm:px-8 pt-1.5 sm:pt-6 pb-8 sm:pb-14"
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3 mb-1.5 sm:mb-3 min-w-0">
            <h2 className="font-[var(--font-display)] text-lg sm:text-3xl font-bold tracking-[-0.03em] text-white truncate min-w-0 flex-1">
              <span className="sm:hidden">2. Samples</span>
              <span className="hidden sm:inline">2. {activeTierConfig.label} samples</span>
            </h2>

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => selectSiteAt(siteIndex - 1, 'arrow')}
                aria-label="Previous sample website"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-[8px] sm:rounded-[10px] border border-[#4f587b]/35 bg-[#090c1e] text-[#d6dff5] hover:border-[#00e5ff]/60 active:translate-y-[1px] active:scale-95 transition-all"
              >
                <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </button>
              <span className="text-xs sm:text-sm font-semibold tabular-nums px-1 sm:px-2 text-[#9ca5ba]">
                {siteIndex + 1} / {tierSites.length}
              </span>
              <button
                type="button"
                onClick={() => selectSiteAt(siteIndex + 1, 'arrow')}
                aria-label="Next sample website"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-[8px] sm:rounded-[10px] border border-[#4f587b]/35 bg-[#090c1e] text-[#d6dff5] hover:border-[#00e5ff]/60 active:translate-y-[1px] active:scale-95 transition-all"
              >
                <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <AnimatePresence>
            {toastMessage ? (
              <motion.div
                role="status"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mb-2 rounded-[10px] border border-[#a489ff]/40 bg-[#15142b] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#d1c0ff]"
              >
                {toastMessage}
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Service Tabs Track matching vorqiva.gardentiger1.chatgpt.site */}
          <div
            aria-label="Samples in this package"
            className="mb-2 sm:mb-3 flex overflow-x-auto gap-1.5 sm:gap-2 p-1 rounded-[10px] bg-[#050815] border border-white/[0.07] snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:overflow-visible"
          >
            {tierSites.map((site, idx) => {
              const isCurrent = idx === siteIndex;
              return (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => selectSiteAt(idx, 'thumb')}
                  style={
                    isCurrent && !site.locked
                      ? {
                          backgroundImage:
                            'linear-gradient(110deg, #123549 0%, #172847 50%, #292049 100%)',
                        }
                      : undefined
                  }
                  className={`snap-start shrink-0 w-max sm:w-auto text-left rounded-[7px] px-3 py-1.5 sm:px-3.5 sm:py-2.5 min-h-[36px] sm:min-h-[44px] border transition-all duration-150 active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff] ${
                    site.locked
                      ? 'bg-[#090c1e]/60 border-white/[0.05] opacity-65 text-[#77839f]'
                      : isCurrent
                        ? 'text-[#e6edff] border-[#4d6694]/50 shadow-[inset_0_1px_0_rgba(145,228,255,0.16)]'
                        : 'bg-transparent border-transparent text-[#939cb1] hover:bg-white/[0.03] hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <ColorSwatches colors={site.colors} />
                      <span className="text-xs sm:text-sm font-semibold truncate">
                        {site.name}
                      </span>
                    </span>
                    {site.locked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#a489ff] shrink-0">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Claimed</span>
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[11px] font-semibold text-[#00e5ff] shrink-0">
                        Active
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {currentSite ? (
            <div
              className="rounded-[12px] border border-[#636798]/30 bg-gradient-to-br from-[#0e182c] via-[#15142b] to-[#141026] shadow-[inset_0_1px_0_rgba(166,193,255,0.08)] overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {/* Browser Window Frame */}
              <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-1.5 sm:py-2.5 bg-[#090c1e] border-b border-white/[0.07]">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#00e5ff]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#395adc]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7541d8]" />
                </div>

                <div className="flex-1 min-w-0 max-w-xl px-2.5 py-1 rounded-[6px] bg-[#050816] border border-[#626d91]/25 text-[11px] sm:text-xs text-[#9ca5ba] truncate">
                  {activeTierConfig.label} · {currentSite.name}
                </div>

                <a
                  href={currentSite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-[44px] px-2 sm:px-2.5 py-1 rounded-[6px] text-xs font-semibold text-[#71b8ff] hover:text-[#00e5ff] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Open live</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* 16:9 Non-Scrollable Desktop Top Preview + Overlay Button */}
              <div
                ref={previewBoxRef}
                className="relative w-full aspect-video overflow-hidden bg-[#050816] select-none"
              >
                {currentSite.iframeBlocked ? (
                  <div
                    className="relative h-full w-full flex flex-col items-center justify-center p-4 sm:p-10 text-center text-white"
                    style={{
                      backgroundImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(57, 90, 220, 0.25), transparent 70%)',
                    }}
                  >
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 vorqiva-grid-mask" />
                    <p className="relative z-10 text-[11px] sm:text-xs font-semibold tracking-wide text-[#00e5ff] mb-1.5">
                      Desktop Preview · Opens Live
                    </p>
                    <div className="relative z-10 inline-flex items-center gap-2.5">
                      <ColorSwatches colors={currentSite.colors} size="md" />
                      <h3 className="font-[var(--font-display)] text-base sm:text-2xl font-bold max-w-md">
                        {currentSite.name}
                      </h3>
                    </div>
                    <a
                      href={currentSite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="vorqiva-primary-btn relative z-10 mt-3 sm:mt-5 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:translate-y-[1px] transition-all"
                    >
                      <span>See full sample</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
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
                      <span className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-[7px] bg-[#090c1e]/95 text-[#e6edff] border border-[#4d6694]/55 shadow-lg text-xs sm:text-sm font-semibold hover:border-[#00e5ff] active:scale-[0.98] transition-all">
                        <Maximize2 className="h-4 w-4 text-[#00e5ff]" aria-hidden="true" />
                        <span>See full sample</span>
                      </span>
                    </button>
                  </>
                )}
              </div>

              {/* Sample Title & Primary Gradient CTA */}
              <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 bg-[#090c1e]/85 border-t border-white/[0.07]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ColorSwatches colors={currentSite.colors} size="md" />
                  <h3 className="font-[var(--font-display)] text-base sm:text-xl font-bold text-white truncate">
                    {currentSite.name}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleOpenBookModal}
                  className="vorqiva-primary-btn w-full lg:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-[7px] text-white text-sm sm:text-base font-semibold active:translate-y-[1px] active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
                >
                  <span>Book website</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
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
          aria-label={`Full interactive sample: ${currentSite.name}`}
          className="fixed inset-0 z-50 flex flex-col bg-[#050816]"
        >
          <div className="flex items-center justify-between gap-2 px-3 sm:px-5 h-14 bg-[#090c1e] text-white border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setFullSampleOpen(false)}
                aria-label="Close full sample preview"
                className="inline-flex items-center justify-center w-11 h-11 rounded-[7px] bg-white/[0.06] border border-white/[0.08] text-white hover:bg-white/[0.12] active:scale-95 transition-all shrink-0"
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
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-[5px] bg-white/[0.03] border border-[#495777] text-xs font-medium text-white hover:bg-[#4057e7]/15 whitespace-nowrap"
              >
                <span>New tab</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleOpenBookModal}
                className="vorqiva-primary-btn inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all whitespace-nowrap"
              >
                <span>Book website</span>
              </button>
            </div>
          </div>

          <div className="flex-1 w-full bg-white overflow-hidden">
            <iframe
              src={currentSite.url}
              title={`${currentSite.name} full interactive preview`}
              className="w-full h-full border-0"
            />
          </div>
        </div>
      ) : null}

      {/* Claim Your Preview Modal (opened via Book website) */}
      {bookingModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookingModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#050816]/80 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-[12px] border border-[#636798]/35 bg-[#090c1e] text-white shadow-2xl p-5 sm:p-7 max-h-[92vh] overflow-y-auto">
            {submittedName ? (
              <div className="space-y-4" role="status" aria-live="polite">
                <div className="flex items-start justify-between gap-3">
                  <div className="vorqiva-primary-btn inline-flex h-11 w-11 items-center justify-center rounded-full text-white shrink-0">
                    <Check className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    aria-label="Close confirmation"
                    className="inline-flex items-center justify-center w-11 h-11 rounded-[7px] bg-white/[0.06] border border-white/[0.08] text-white hover:bg-white/[0.12] active:scale-95 transition-all shrink-0"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                <h2
                  id="claim-modal-title"
                  className="font-[var(--font-display)] text-xl sm:text-2xl font-bold tracking-tight text-white"
                >
                  You&apos;re locked in, {submittedName}. Your site link is on its way within one business hour.
                </h2>
                <p className="text-sm text-[#9ca5ba]">
                  Selected design: <strong className="text-white">{pickedSite?.name}</strong> ({VORQIVA_CONFIG.tiers[pickedSite?.tier ?? activeTier].label} · {formatCurrency(VORQIVA_CONFIG.tiers[pickedSite?.tier ?? activeTier].salePrice)}).
                </p>
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
                  <a
                    href={VORQIVA_CONFIG.phoneHref}
                    className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-[7px] bg-[#112c29] border border-[#429686] text-[#8ee5c7] text-sm font-semibold hover:bg-[#163935] transition-colors"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>Call {VORQIVA_CONFIG.phoneDisplay}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedName(null);
                      setBookingModalOpen(false);
                    }}
                    className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#9ca5ba] hover:text-white"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      id="claim-modal-title"
                      className="font-[var(--font-display)] text-xl sm:text-2xl font-bold tracking-tight text-white"
                    >
                      Claim your preview
                    </h2>
                    <p className="mt-1 text-sm text-[#9ca5ba]">
                      We&apos;ll add your business details and text your custom link within one business hour.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    aria-label="Close booking form"
                    className="inline-flex items-center justify-center w-11 h-11 rounded-[7px] bg-white/[0.06] border border-white/[0.08] text-white hover:bg-white/[0.12] active:scale-95 transition-all shrink-0"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {pickedSite ? (
                  <div className="rounded-[8px] border border-[#626d91]/30 bg-[#070c1a] px-3.5 py-2.5 text-sm">
                    <p className="inline-flex items-center gap-2 font-semibold text-[#00e5ff]">
                      <ColorSwatches colors={pickedSite.colors} />
                      <span>Selected: {pickedSite.name}</span>
                    </p>
                    <p className="text-[#cbd5f0] tabular-nums mt-0.5">
                      {VORQIVA_CONFIG.tiers[pickedSite.tier].label} ·{' '}
                      {formatCurrency(VORQIVA_CONFIG.tiers[pickedSite.tier].salePrice)}{' '}
                      <span className="line-through text-xs text-[#7784a3]">
                        {formatCurrency(VORQIVA_CONFIG.tiers[pickedSite.tier].regularPrice)}
                      </span>
                    </p>
                  </div>
                ) : null}

                <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="lead-name"
                        className="block text-sm font-semibold text-white mb-1.5"
                      >
                        Your name
                      </label>
                      <input
                        ref={nameInputRef}
                        id="lead-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        value={name}
                        onFocus={handleFormStart}
                        onChange={(e) => {
                          handleFormStart();
                          setName(e.target.value);
                        }}
                        placeholder="Alex Mercer"
                        className="w-full min-h-[48px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-base focus:outline-none focus:ring-2 focus:ring-[#395adc]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="lead-phone"
                        className="block text-sm font-semibold text-white mb-1.5"
                      >
                        Mobile phone
                      </label>
                      <input
                        id="lead-phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        required
                        value={phone}
                        onFocus={handleFormStart}
                        onChange={(e) => {
                          handleFormStart();
                          setPhone(formatPhoneNumber(e.target.value));
                        }}
                        placeholder="(909) 555-0148"
                        className="w-full min-h-[48px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#395adc]"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 min-h-[44px] pt-1 cursor-pointer text-sm text-[#9ca5ba]">
                    <input
                      type="checkbox"
                      checked={newsletter}
                      onChange={(e) => setNewsletter(e.target.checked)}
                      className="mt-0.5 h-5 w-5 rounded border-[#4f587b]/50 accent-[#395adc] shrink-0"
                    />
                    <span>Send occasional website tips &amp; seasonal offers (optional).</span>
                  </label>

                  {formError ? (
                    <p role="alert" className="text-sm font-semibold text-[#fca5a5]">
                      {formError}
                    </p>
                  ) : null}

                  <div className="pt-1 space-y-2.5">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="vorqiva-primary-btn w-full inline-flex items-center justify-center gap-2 min-h-[48px] px-8 py-3 rounded-[7px] text-white text-base font-semibold disabled:opacity-60 active:translate-y-[1px] active:scale-[0.98] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00e5ff]"
                    >
                      <span>{isSubmitting ? 'Sending...' : 'Claim this design'}</span>
                    </button>
                    <p className="flex items-center gap-1.5 text-xs text-[#9ca5ba]">
                      <ShieldCheck className="h-4 w-4 text-[#71b8ff] shrink-0" aria-hidden="true" />
                      <span>No payment. No commitment. We&apos;ll text you within one business hour.</span>
                    </p>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Mobile-First Thumb Zone Sticky Bar */}
      <div
        className="fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#050816]/95 backdrop-blur-xl text-white px-3 sm:px-4 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
      >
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

          <button
            type="button"
            onClick={handleOpenBookModal}
            className="vorqiva-primary-btn inline-flex items-center justify-center min-h-[44px] px-3 sm:px-5 py-2 rounded-[7px] text-xs sm:text-sm font-semibold text-white active:scale-[0.98] transition-all whitespace-nowrap"
          >
            Book website
          </button>
        </div>
      </div>
    </>
  );
}
