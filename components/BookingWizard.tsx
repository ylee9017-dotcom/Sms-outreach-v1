'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Briefcase,
  Building,
  Mail,
  User,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import {
  buildClaimPayload,
  formatCurrency,
  formatPhoneNumber,
  isValidUSPhone,
  type ClaimSubmissionPayload,
} from '@/lib/vorqiva-logic';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';

const SHORT_TIER_LABEL: Record<TierId, string> = {
  budget: 'Budget',
  value: 'Value',
  top: 'Top Tier',
};

const QUICK_PREVIEW_WIDTH = 1280;
const QUICK_PREVIEW_HEIGHT = 720;

interface BookingWizardProps {
  initialTier?: TierId;
  initialSiteId?: string;
  isModal?: boolean;
  onClose?: () => void;
}

export function BookingWizard({
  initialTier,
  initialSiteId,
  isModal = false,
  onClose,
}: BookingWizardProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Selected tier & sample
  const [selectedTier, setSelectedTier] = useState<TierId>(
    initialTier ?? VORQIVA_CONFIG.tierOrder[0] ?? 'budget',
  );
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    initialSiteId ??
      VORQIVA_CONFIG.sites.find((s) => s.tier === (initialTier ?? 'budget'))?.id ??
      VORQIVA_CONFIG.sites[0].id,
  );

  // Field states
  // Step 1: Contact
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Step 2: Business
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');

  // Step 3: Operations
  const [serviceAreas, setServiceAreas] = useState('');
  const [timings, setTimings] = useState('');
  const [experience, setExperience] = useState('');
  const [teamCount, setTeamCount] = useState('');
  const [newsletter, setNewsletter] = useState(false);

  // Submission & Validation
  const [stepError, setStepError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<ClaimSubmissionPayload | null>(null);

  const formStartedRef = useRef(false);
  const quickPreviewRef = useRef<HTMLDivElement | null>(null);
  const [quickPreviewScale, setQuickPreviewScale] = useState<number>(0.24);

  const currentTierConfig = VORQIVA_CONFIG.tiers[selectedTier];
  const currentSite =
    VORQIVA_CONFIG.sites.find((s) => s.id === selectedSiteId) ?? VORQIVA_CONFIG.sites[0];

  const availableSitesForTier = VORQIVA_CONFIG.sites.filter((s) => s.tier === selectedTier);

  useEffect(() => {
    if (currentStep !== 2 || submittedData) return;
    const el = quickPreviewRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setQuickPreviewScale(width / QUICK_PREVIEW_WIDTH);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [currentStep, currentSite?.id, submittedData]);

  function markFormStart() {
    if (formStartedRef.current) return;
    formStartedRef.current = true;
    trackVorqivaEvent('form_start', {
      tierId: selectedTier,
      siteId: selectedSiteId,
    });
  }

  function validateStep(step: 1 | 2 | 3): boolean {
    setStepError(null);
    if (step === 1) {
      if (name.trim().length < 2) {
        setStepError('Please enter your full name.');
        return false;
      }
      if (!isValidUSPhone(phone)) {
        setStepError('Please enter a valid 10-digit mobile phone number for text link delivery.');
        return false;
      }
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setStepError('Please enter a valid email address or leave it blank.');
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (businessName.trim().length < 2) {
        setStepError('Please enter your business or company name.');
        return false;
      }
      return true;
    }

    return true;
  }

  function handleNext() {
    if (validateStep(currentStep)) {
      if (currentStep === 1) setCurrentStep(2);
      else if (currentStep === 2) setCurrentStep(3);
    }
  }

  function handleBack() {
    setStepError(null);
    if (currentStep === 3) setCurrentStep(2);
    else if (currentStep === 2) setCurrentStep(1);
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2)) {
      return;
    }

    const payload = buildClaimPayload({
      name: name.trim(),
      phone,
      businessName: businessName.trim(),
      businessPhone: businessPhone.trim() || phone,
      email: email.trim(),
      serviceAreas: serviceAreas.trim(),
      timings: timings.trim(),
      experience: experience.trim(),
      teamCount: teamCount.trim(),
      tier: currentTierConfig,
      site: currentSite,
      newsletter,
    });

    setIsSubmitting(true);
    setStepError(null);

    try {
      if (VORQIVA_CONFIG.webhookEndpoint) {
        const res = await fetch(VORQIVA_CONFIG.webhookEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Submission failed. Please call us directly.');
        }
      }

      setSubmittedData(payload);
      trackVorqivaEvent('form_submit', {
        tierId: payload.tier,
        siteId: payload.site,
        businessName: payload.businessName,
      });
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  // If already submitted, display confirmation view
  if (submittedData) {
    return (
      <div className="bg-[#090d22] border border-[#00e5ff]/30 rounded-[12px] p-5 sm:p-7 shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-[#00e5ff]/15 border border-[#00e5ff]/40 flex items-center justify-center text-[#00e5ff] shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white leading-snug">
              You&apos;re all set, {submittedData.name}!
            </h2>
            <p className="text-xs sm:text-sm text-[#9ca5ba]">
              We&apos;ll text your live custom demo to{' '}
              <strong className="text-white font-mono">{submittedData.phone}</strong> in 1 business hour.
            </p>
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="bg-[#050816] rounded-[8px] p-4 border border-white/[0.08] text-xs space-y-3 mb-5">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
            <span className="text-[#8c9ab3]">Customized Sample:</span>
            <span className="font-semibold text-[#00e5ff]">{currentSite.name}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#cbd5f0]">
            <div>
              <span className="text-[#8c9ab3]">Business Name:</span>{' '}
              <strong className="text-white">{submittedData.businessName}</strong>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Business Phone:</span>{' '}
              <span className="text-white font-mono">{submittedData.businessPhone}</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Contact Person:</span>{' '}
              <span>{submittedData.name} ({submittedData.phone})</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Email Address:</span>{' '}
              <span>{submittedData.email || '—'}</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Service Areas:</span>{' '}
              <span>{submittedData.serviceAreas || 'Full Metro Area'}</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Operating Hours:</span>{' '}
              <span>{submittedData.timings || 'Standard Business Hours'}</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Experience:</span>{' '}
              <span>{submittedData.experience || 'Experienced'}</span>
            </div>
            <div>
              <span className="text-[#8c9ab3]">Team Members:</span>{' '}
              <span>{submittedData.teamCount || 'Dedicated Crew'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <a
            href={VORQIVA_CONFIG.phoneHref}
            className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[7px] bg-white/[0.04] border border-[#00e5ff]/40 text-[#91e4ff] text-xs font-semibold hover:bg-[#00e5ff]/10 transition-all"
          >
            <Phone className="h-4 w-4" />
            <span>Call {VORQIVA_CONFIG.phoneDisplay}</span>
          </a>
          {isModal && onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[7px] bg-[#395adc] text-white text-xs font-semibold hover:bg-[#4669eb] transition-all"
            >
              Done
            </button>
          ) : (
            <Link
              href="/samples"
              className="w-full sm:w-auto inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-[7px] bg-[#395adc] text-white text-xs font-semibold hover:bg-[#4669eb] transition-all"
            >
              Browse More Samples
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#090d22] border border-[#395adc]/35 rounded-[12px] p-4 sm:p-7 shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
      {/* Multi-Step Header / Progress Indicator */}
      <div className="mb-5 sm:mb-6">
        <div className={`flex items-center justify-between gap-2 mb-2 ${isModal ? 'pr-9' : ''}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#00e5ff]/15 border border-[#00e5ff]/40 text-[#00e5ff] text-xs font-bold font-mono shrink-0">
              {currentStep}
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-white tracking-wide uppercase truncate">
              Step {currentStep} of 3:{' '}
              {currentStep === 1
                ? 'Your Contact Info'
                : currentStep === 2
                ? 'Business Details & Design'
                : 'Coverage & Operations'}
            </span>
          </div>
          <span className="text-[11px] text-[#8c9ab3] font-mono shrink-0">
            {currentStep === 1 ? '33%' : currentStep === 2 ? '66%' : '100%'}
          </span>
        </div>

        {/* Step Progress Bar */}
        <div className="h-1.5 w-full bg-[#131a38] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#00e5ff] to-[#395adc] transition-all duration-300"
            style={{ width: currentStep === 1 ? '33.3%' : currentStep === 2 ? '66.6%' : '100%' }}
          />
        </div>

        {/* Step Tabs */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 mt-3">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`min-h-[36px] py-1.5 px-2 text-[11px] rounded-[5px] text-center font-medium transition-all ${
              currentStep === 1
                ? 'bg-[#395adc]/25 border border-[#00e5ff]/40 text-[#00e5ff]'
                : 'bg-white/[0.02] border border-transparent text-[#8c9ab3] hover:text-white'
            }`}
          >
            1. Contact
          </button>
          <button
            type="button"
            onClick={() => validateStep(1) && setCurrentStep(2)}
            className={`min-h-[36px] py-1.5 px-2 text-[11px] rounded-[5px] text-center font-medium transition-all ${
              currentStep === 2
                ? 'bg-[#395adc]/25 border border-[#00e5ff]/40 text-[#00e5ff]'
                : 'bg-white/[0.02] border border-transparent text-[#8c9ab3] hover:text-white'
            }`}
          >
            2. Business
          </button>
          <button
            type="button"
            onClick={() => validateStep(1) && validateStep(2) && setCurrentStep(3)}
            className={`min-h-[36px] py-1.5 px-2 text-[11px] rounded-[5px] text-center font-medium transition-all ${
              currentStep === 3
                ? 'bg-[#395adc]/25 border border-[#00e5ff]/40 text-[#00e5ff]'
                : 'bg-white/[0.02] border border-transparent text-[#8c9ab3] hover:text-white'
            }`}
          >
            3. Operations
          </button>
        </div>
      </div>

      {stepError ? (
        <div className="mb-4 p-3 rounded-[6px] border border-[#ff4d6d]/40 bg-[#ff4d6d]/10 text-xs text-[#ff99aa] flex items-center gap-2">
          <span>{stepError}</span>
        </div>
      ) : null}

      <form onSubmit={handleFinalSubmit} noValidate>
        {/* STEP 1: CONTACT INFO */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.06] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <User className="h-4 w-4 text-[#00e5ff]" />
                <span>Who should we text the custom preview link to?</span>
              </h3>
              <p className="text-xs text-[#8c9ab3] mt-0.5">
                We customize the sample and send a private preview link in 1 business hour.
              </p>
            </div>

            <div>
              <label htmlFor="wizard-name" className="block text-xs font-semibold text-white mb-1">
                Your Name <span className="text-[#00e5ff]">*</span>
              </label>
              <input
                id="wizard-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setName(e.target.value);
                }}
                placeholder="Alex Mercer"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
            </div>

            <div>
              <label htmlFor="wizard-phone" className="block text-xs font-semibold text-white mb-1">
                Your Mobile Phone Number <span className="text-[#00e5ff]">*</span>
              </label>
              <input
                id="wizard-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                value={phone}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setPhone(formatPhoneNumber(e.target.value));
                }}
                placeholder="(909) 555-0148"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
              <span className="block mt-1 text-[11px] text-[#8c9ab3]">
                Your link will be texted here as soon as your sample is rendered.
              </span>
            </div>

            <div>
              <label htmlFor="wizard-email" className="block text-xs font-semibold text-white mb-1">
                Email Address <span className="text-[#8c9ab3] font-normal">(Optional backup)</span>
              </label>
              <input
                id="wizard-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setEmail(e.target.value);
                }}
                placeholder="alex@mercertowing.com"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
            </div>

            <div className="pt-3">
              <button
                type="button"
                onClick={handleNext}
                className="vorqiva-primary-btn w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all"
              >
                <span>Continue to Business Details</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: BUSINESS IDENTITY & DESIGN SELECTION */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.06] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Building className="h-4 w-4 text-[#00e5ff]" />
                <span>Your Business & Design Selection</span>
              </h3>
              <p className="text-xs text-[#8c9ab3] mt-0.5">
                We inject your actual business name and line directly into the live preview.
              </p>
            </div>

            <div>
              <label htmlFor="wizard-biz-name" className="block text-xs font-semibold text-white mb-1">
                Business Name <span className="text-[#00e5ff]">*</span>
              </label>
              <input
                id="wizard-biz-name"
                name="businessName"
                type="text"
                required
                value={businessName}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setBusinessName(e.target.value);
                }}
                placeholder="Mercer Towing & Recovery"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
            </div>

            <div>
              <label htmlFor="wizard-biz-phone" className="block text-xs font-semibold text-white mb-1">
                Business Phone / Dispatch Line{' '}
                <span className="text-[#8c9ab3] font-normal">(Leave blank if same as mobile)</span>
              </label>
              <input
                id="wizard-biz-phone"
                name="businessPhone"
                type="tel"
                inputMode="numeric"
                value={businessPhone}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setBusinessPhone(formatPhoneNumber(e.target.value));
                }}
                placeholder="(909) 515-7207"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
            </div>

            {/* Select Tier & Sample */}
            <div className="bg-[#050816] rounded-[8px] p-3 border border-white/[0.08] space-y-2.5">
              <label className="block text-xs font-semibold text-[#cbd5f0]">
                Selected Package & Design:
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {VORQIVA_CONFIG.tierOrder.map((tid) => {
                  const t = VORQIVA_CONFIG.tiers[tid];
                  const sel = selectedTier === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        setSelectedTier(tid);
                        const first = VORQIVA_CONFIG.sites.find((s) => s.tier === tid);
                        if (first) setSelectedSiteId(first.id);
                      }}
                      className={`p-2 rounded-[6px] text-left transition-all ${
                        sel
                          ? 'bg-[#395adc]/35 border border-[#00e5ff] text-white shadow-[0_0_12px_rgba(0,229,255,0.2)]'
                          : 'bg-white/[0.03] border border-white/[0.06] text-[#8c9ab3] hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] sm:text-xs font-semibold truncate">
                        <span className="hidden sm:inline">{t.label}</span>
                        <span className="sm:hidden">{SHORT_TIER_LABEL[tid] ?? t.label}</span>
                      </div>
                      <div className="text-xs font-bold text-[#91e4ff]">{formatCurrency(t.salePrice)}</div>
                    </button>
                  );
                })}
              </div>

              {/* Sample Site Chips */}
              <div className="pt-1">
                <span className="block text-[11px] text-[#8c9ab3] mb-1.5">Choose Design Colorway:</span>
                <div className="flex flex-wrap gap-1.5">
                  {availableSitesForTier.map((site) => {
                    const sel = selectedSiteId === site.id;
                    return (
                      <button
                        key={site.id}
                        type="button"
                        onClick={() => setSelectedSiteId(site.id)}
                        className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[5px] text-xs transition-all ${
                          sel
                            ? 'bg-white/[0.1] border border-[#00e5ff] text-white font-semibold'
                            : 'bg-white/[0.02] border border-white/[0.06] text-[#8c9ab3] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex -space-x-1 shrink-0">
                          {site.colors.map((c, i) => (
                            <span
                              key={i}
                              className="h-2 w-2 rounded-full ring-1 ring-black"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </span>
                        <span>{site.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Preview Box */}
              {currentSite && !currentSite.iframeBlocked ? (
                <div className="mt-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#8c9ab3] mb-1.5">
                    <span className="font-medium text-white flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-[#00e5ff] shrink-0" />
                      <span className="truncate">Quick Preview: {currentSite.name}</span>
                    </span>
                    <a
                      href={currentSite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00e5ff] hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Open live ↗</span>
                    </a>
                  </div>
                  <div
                    ref={quickPreviewRef}
                    className="relative w-full aspect-video rounded-[6px] overflow-hidden bg-white border border-white/[0.1] select-none"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden bg-white"
                      style={{
                        width: `${QUICK_PREVIEW_WIDTH}px`,
                        height: `${QUICK_PREVIEW_HEIGHT}px`,
                        transform: `scale(${quickPreviewScale})`,
                      }}
                    >
                      <iframe
                        key={currentSite.id}
                        src={currentSite.url}
                        title={`${currentSite.name} quick preview`}
                        tabIndex={-1}
                        scrolling="no"
                        className="w-full h-full border-0 pointer-events-none"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              ) : currentSite ? (
                <div className="mt-3 pt-3 border-t border-white/[0.06]">
                  <div className="flex items-center justify-between text-[11px] text-[#8c9ab3]">
                    <span className="text-white font-medium">{currentSite.name} (Desktop Preview)</span>
                    <a
                      href={currentSite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00e5ff] hover:underline"
                    >
                      Open full sample ↗
                    </a>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={handleBack}
                className="w-auto inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-[7px] bg-white/[0.04] border border-white/[0.1] text-[#cbd5f0] text-xs font-semibold hover:bg-white/[0.08] transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="vorqiva-primary-btn flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all"
              >
                <span>Continue to Operations</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: OPERATIONS & SCALE */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div className="border-b border-white/[0.06] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#00e5ff]" />
                <span>Operations, Coverage & Scale</span>
              </h3>
              <p className="text-xs text-[#8c9ab3] mt-0.5">
                We tailor your services, badges, and response zones based on your answers.
              </p>
            </div>

            <div>
              <label htmlFor="wizard-areas" className="block text-xs font-semibold text-white mb-1">
                Service Areas / Cities Covered
              </label>
              <input
                id="wizard-areas"
                name="serviceAreas"
                type="text"
                value={serviceAreas}
                onFocus={markFormStart}
                onChange={(e) => {
                  markFormStart();
                  setServiceAreas(e.target.value);
                }}
                placeholder="Rivertown, Metro Area, I-40 corridor"
                className="w-full min-h-[44px] px-3.5 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="wizard-timings" className="block text-xs font-semibold text-white mb-1">
                  Operating Timings
                </label>
                <input
                  id="wizard-timings"
                  name="timings"
                  type="text"
                  value={timings}
                  onFocus={markFormStart}
                  onChange={(e) => {
                    markFormStart();
                    setTimings(e.target.value);
                  }}
                  placeholder="24/7 or Mon-Sat 8-6"
                  className="w-full min-h-[44px] px-3 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
                />
              </div>

              <div>
                <label htmlFor="wizard-exp" className="block text-xs font-semibold text-white mb-1">
                  Experience (Years)
                </label>
                <input
                  id="wizard-exp"
                  name="experience"
                  type="text"
                  value={experience}
                  onFocus={markFormStart}
                  onChange={(e) => {
                    markFormStart();
                    setExperience(e.target.value);
                  }}
                  placeholder="8+ Years"
                  className="w-full min-h-[44px] px-3 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
                />
              </div>

              <div>
                <label htmlFor="wizard-team" className="block text-xs font-semibold text-white mb-1">
                  Team Members Count
                </label>
                <input
                  id="wizard-team"
                  name="teamCount"
                  type="text"
                  value={teamCount}
                  onFocus={markFormStart}
                  onChange={(e) => {
                    markFormStart();
                    setTeamCount(e.target.value);
                  }}
                  placeholder="4-6 Technicians"
                  className="w-full min-h-[44px] px-3 rounded-[7px] border border-[#626d91]/30 bg-[#070c1a] text-[#d6dff5] placeholder:text-[#667591] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#395adc]"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#8c9ab3] pt-1">
              <input
                type="checkbox"
                checked={newsletter}
                onChange={(e) => setNewsletter(e.target.checked)}
                className="mt-0.5 rounded border-[#626d91]/40 bg-[#070c1a] text-[#00e5ff] focus:ring-[#395adc]"
              />
              <span>Send occasional website tips & seasonal growth updates (optional).</span>
            </label>

            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={handleBack}
                disabled={isSubmitting}
                className="w-auto inline-flex items-center justify-center gap-1.5 min-h-[46px] px-4 py-2.5 rounded-[7px] bg-white/[0.04] border border-white/[0.1] text-[#cbd5f0] text-xs font-semibold hover:bg-white/[0.08] transition-all"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="vorqiva-primary-btn flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[7px] text-white text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all"
              >
                {isSubmitting ? (
                  <span>Generating your custom link...</span>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Send My Free Demo Link</span>
                  </>
                )}
              </button>
            </div>

            <div className="text-center">
              <span className="text-[11px] text-[#7888a7]">
                100% Free · No credit card required · Texted & customized within 1 business hour
              </span>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
