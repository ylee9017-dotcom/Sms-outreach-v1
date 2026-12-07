'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Phone } from 'lucide-react';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import {
  buildClaimPayload,
  formatPhoneNumber,
  isValidUSPhone,
  type ClaimSubmissionPayload,
} from '@/lib/vorqiva-logic';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';

export type PickedSelection =
  | {
      kind: 'design';
      slotId: string;
      tier: TierId;
      designNumber: number;
      label: string;
      price: string;
      site: SampleSite | null;
    }
  | {
      kind: 'custom';
      label: string;
      price: string;
    };

interface BookingFormCardProps {
  selection: PickedSelection | null;
  onResetSelection?: () => void;
}

const PREVIEW_WIDTH = 1280;
const PREVIEW_HEIGHT = 720;

export function BookingFormCard({ selection, onResetSelection }: BookingFormCardProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceAreas, setServiceAreas] = useState('');
  const [timings, setTimings] = useState('');
  const [experience, setExperience] = useState('');
  const [teamCount, setTeamCount] = useState('');
  const [showOpsFields, setShowOpsFields] = useState(false);
  const [newsletter, setNewsletter] = useState(true);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<ClaimSubmissionPayload | null>(null);
  const [mailtoFallback, setMailtoFallback] = useState('#');

  const quickPreviewRef = useRef<HTMLDivElement | null>(null);
  const [quickPreviewScale, setQuickPreviewScale] = useState(0.25);

  const selectedSite = selection?.kind === 'design' ? selection.site : null;

  useEffect(() => {
    if (!selectedSite || selectedSite.iframeBlocked || submittedData) return;
    const el = quickPreviewRef.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setQuickPreviewScale(width / PREVIEW_WIDTH);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selectedSite, submittedData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!selection) {
      setErrorMsg('Please pick a design first.');
      return;
    }
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!isValidUSPhone(phone)) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address or leave it blank.');
      return;
    }

    const tierObj =
      selection.kind === 'custom'
        ? { id: 'custom' as const, label: selection.label }
        : VORQIVA_CONFIG.tiers[selection.tier];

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
      tier: tierObj,
      site: selection.kind === 'design' ? selection.site : null,
      selectedLabel: `${selection.label} (${selection.price})`,
      newsletter,
    });

    const mailBody = [
      'New website booking',
      '',
      `Package: ${selection.label} (${selection.price})`,
      `Name: ${payload.name}`,
      `Phone: ${payload.phone}`,
      `Business: ${payload.businessName || '-'}`,
      `Business Phone: ${payload.businessPhone || payload.phone}`,
      `Email: ${payload.email || '-'}`,
      `Service Areas: ${payload.serviceAreas || '-'}`,
      `Timings: ${payload.timings || '-'}`,
      `Experience: ${payload.experience || '-'}`,
      `Team Members: ${payload.teamCount || '-'}`,
      `Newsletter: ${payload.newsletter ? 'Yes' : 'No'}`,
    ].join('\n');

    setMailtoFallback(
      `mailto:${VORQIVA_CONFIG.email}?subject=${encodeURIComponent(
        `New booking: ${selection.label}`,
      )}&body=${encodeURIComponent(mailBody)}`,
    );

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
          throw new Error(data.error || 'Submission failed. Please try again.');
        }
      }

      setSubmittedData(payload);
      trackVorqivaEvent('form_submit', {
        tierId: payload.tier,
        siteId: payload.site,
        businessName: payload.businessName,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submittedData) {
    return (
      <section
        id="form"
        className="scroll-mt-20 rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-5 sm:p-7"
      >
        <div className="text-center py-3 space-y-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vq-soft)] text-[var(--vq-ok)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-ink)]">
            You&apos;re booked!
          </h2>
          <p className="text-sm sm:text-base text-[var(--vq-mute)] max-w-md mx-auto">
            We&apos;ll send your ready website link within 1 hour to{' '}
            <strong className="text-[var(--vq-ink)] font-mono tabular-nums">
              {submittedData.phone}
            </strong>
            .
          </p>

          <div className="mt-4 rounded-[12px] border border-[var(--vq-line)] bg-[var(--vq-bg)] p-4 text-left text-xs space-y-1.5 max-w-md mx-auto">
            {submittedData.selectedLabel ? (
              <div>
                <span className="text-[var(--vq-mute)]">Selected:</span>{' '}
                <strong className="text-[var(--vq-ink)]">{submittedData.selectedLabel}</strong>
              </div>
            ) : null}
            <div>
              <span className="text-[var(--vq-mute)]">Name:</span>{' '}
              <span className="text-[var(--vq-ink)]">{submittedData.name}</span>
            </div>
            {submittedData.businessName ? (
              <div>
                <span className="text-[var(--vq-mute)]">Business:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.businessName}</span>
              </div>
            ) : null}
            {submittedData.businessPhone ? (
              <div>
                <span className="text-[var(--vq-mute)]">Business Phone:</span>{' '}
                <span className="text-[var(--vq-ink)] font-mono tabular-nums">
                  {submittedData.businessPhone}
                </span>
              </div>
            ) : null}
            {submittedData.email ? (
              <div>
                <span className="text-[var(--vq-mute)]">Email:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.email}</span>
              </div>
            ) : null}
            {submittedData.serviceAreas ? (
              <div>
                <span className="text-[var(--vq-mute)]">Service Areas:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.serviceAreas}</span>
              </div>
            ) : null}
            {submittedData.timings ? (
              <div>
                <span className="text-[var(--vq-mute)]">Timings:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.timings}</span>
              </div>
            ) : null}
            {submittedData.experience ? (
              <div>
                <span className="text-[var(--vq-mute)]">Experience:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.experience}</span>
              </div>
            ) : null}
            {submittedData.teamCount ? (
              <div>
                <span className="text-[var(--vq-mute)]">Team Members:</span>{' '}
                <span className="text-[var(--vq-ink)]">{submittedData.teamCount}</span>
              </div>
            ) : null}
          </div>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5 max-w-md mx-auto">
            <a
              href={VORQIVA_CONFIG.phoneHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] border-2 border-[var(--vq-brand)] text-[var(--vq-brand)] text-sm font-bold hover:bg-[var(--vq-soft)] transition-colors whitespace-nowrap"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{VORQIVA_CONFIG.phoneDisplay}</span>
            </a>

            <a
              href={mailtoFallback}
              className="text-xs font-bold text-[var(--vq-brand)] hover:underline px-3 py-2"
            >
              Send email copy
            </a>

            <button
              type="button"
              onClick={() => {
                setSubmittedData(null);
                onResetSelection?.();
              }}
              className="text-xs font-semibold text-[var(--vq-mute)] hover:text-[var(--vq-ink)] px-2 py-2"
            >
              Pick another
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="form"
      className="scroll-mt-20 rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-5 sm:p-6"
    >
      <h2 className="font-[var(--font-display)] text-xl sm:text-[22px] font-extrabold text-[var(--vq-ink)]">
        Almost there
      </h2>

      <p className="mt-1 text-sm sm:text-[15px] text-[var(--vq-mute)] mb-4">
        {selection ? (
          <>
            You picked:{' '}
            <strong className="text-[var(--vq-ink)]">
              {selection.label} ({selection.price})
            </strong>
          </>
        ) : (
          'Pick a design above to continue.'
        )}
      </p>

      {/* Live Quick Preview when an open design with an embeddable URL is selected */}
      {selectedSite ? (
        <div className="mb-5 rounded-[12px] border border-[var(--vq-line)] bg-[var(--vq-bg)] p-3">
          <div className="flex items-center justify-between gap-2 mb-2 text-xs">
            <span className="font-semibold text-[var(--vq-ink)] truncate">
              Quick Preview · {selectedSite.name}
            </span>
            <a
              href={selectedSite.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[var(--vq-brand)] hover:underline shrink-0 whitespace-nowrap"
            >
              <span>Open live</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {selectedSite.iframeBlocked ? (
            <div className="rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[var(--vq-ink)]">{selectedSite.name}</p>
                <p className="text-xs text-[var(--vq-mute)] mt-0.5">{selectedSite.tagline}</p>
              </div>
              <a
                href={selectedSite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs font-bold whitespace-nowrap shrink-0"
              >
                <span>Open live preview</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div
              ref={quickPreviewRef}
              className="relative w-full aspect-video rounded-[8px] overflow-hidden border border-[var(--vq-line)] bg-white select-none"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 origin-top-left overflow-hidden bg-white"
                style={{
                  width: `${PREVIEW_WIDTH}px`,
                  height: `${PREVIEW_HEIGHT}px`,
                  transform: `scale(${quickPreviewScale})`,
                }}
              >
                <iframe
                  key={selectedSite.id}
                  src={selectedSite.url}
                  title={`${selectedSite.name} quick preview`}
                  tabIndex={-1}
                  scrolling="no"
                  className="w-full h-full border-0 pointer-events-none"
                  loading="lazy"
                />
              </div>
            </div>
          )}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="book-name" className="block text-sm font-semibold text-[var(--vq-ink)] mb-1">
              Your name
            </label>
            <input
              id="book-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="w-full min-h-[46px] px-3 py-2.5 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-base focus:outline-none focus:border-[var(--vq-brand)]"
            />
          </div>

          <div>
            <label htmlFor="book-phone" className="block text-sm font-semibold text-[var(--vq-ink)] mb-1">
              Phone number
            </label>
            <input
              id="book-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
              placeholder="Best number to reach you"
              className="w-full min-h-[46px] px-3 py-2.5 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-base font-mono tabular-nums focus:outline-none focus:border-[var(--vq-brand)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="book-biz" className="block text-sm font-semibold text-[var(--vq-ink)] mb-1">
              Business name
            </label>
            <input
              id="book-biz"
              type="text"
              autoComplete="organization"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your business name"
              className="w-full min-h-[46px] px-3 py-2.5 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-base focus:outline-none focus:border-[var(--vq-brand)]"
            />
          </div>

          <div>
            <label htmlFor="book-biz-phone" className="block text-sm font-semibold text-[var(--vq-ink)] mb-1">
              Business number{' '}
              <span className="font-normal text-xs text-[var(--vq-mute)]">(optional)</span>
            </label>
            <input
              id="book-biz-phone"
              type="tel"
              inputMode="tel"
              value={businessPhone}
              onChange={(e) => setBusinessPhone(formatPhoneNumber(e.target.value))}
              placeholder="If different from your mobile"
              className="w-full min-h-[46px] px-3 py-2.5 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-base font-mono tabular-nums focus:outline-none focus:border-[var(--vq-brand)]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="book-email" className="block text-sm font-semibold text-[var(--vq-ink)] mb-1">
            Email (for your site link)
          </label>
          <input
            id="book-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@business.com"
            className="w-full min-h-[46px] px-3 py-2.5 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-base focus:outline-none focus:border-[var(--vq-brand)]"
          />
        </div>

        {/* Optional business details toggle */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowOpsFields((v) => !v)}
            aria-expanded={showOpsFields}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--vq-brand)] hover:underline py-1"
          >
            {showOpsFields ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {showOpsFields
                ? 'Hide extra business details'
                : 'Add service areas, hours, experience & team size (optional)'}
            </span>
          </button>

          {showOpsFields ? (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-[var(--vq-line)]">
              <div>
                <label htmlFor="book-areas" className="block text-xs font-semibold text-[var(--vq-ink)] mb-1">
                  Service areas
                </label>
                <input
                  id="book-areas"
                  type="text"
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  placeholder="Cities or corridor covered"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-sm focus:outline-none focus:border-[var(--vq-brand)]"
                />
              </div>

              <div>
                <label htmlFor="book-timings" className="block text-xs font-semibold text-[var(--vq-ink)] mb-1">
                  Operating timings
                </label>
                <input
                  id="book-timings"
                  type="text"
                  value={timings}
                  onChange={(e) => setTimings(e.target.value)}
                  placeholder="24/7 or Mon–Sat 8am–6pm"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-sm focus:outline-none focus:border-[var(--vq-brand)]"
                />
              </div>

              <div>
                <label htmlFor="book-exp" className="block text-xs font-semibold text-[var(--vq-ink)] mb-1">
                  Years of experience
                </label>
                <input
                  id="book-exp"
                  type="text"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="8+ Years"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-sm focus:outline-none focus:border-[var(--vq-brand)]"
                />
              </div>

              <div>
                <label htmlFor="book-team" className="block text-xs font-semibold text-[var(--vq-ink)] mb-1">
                  Team members count
                </label>
                <input
                  id="book-team"
                  type="text"
                  value={teamCount}
                  onChange={(e) => setTeamCount(e.target.value)}
                  placeholder="4–6 Crew / Technicians"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border-2 border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)]/70 text-sm focus:outline-none focus:border-[var(--vq-brand)]"
                />
              </div>
            </div>
          ) : null}
        </div>

        <label className="flex items-start gap-2.5 pt-1 cursor-pointer text-sm text-[var(--vq-mute)]">
          <input
            type="checkbox"
            checked={newsletter}
            onChange={(e) => setNewsletter(e.target.checked)}
            className="mt-0.5 h-5 w-5 rounded accent-[var(--vq-brand)] shrink-0"
          />
          <span>Yes, subscribe me to offers and the newsletter.</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[48px] px-5 py-3 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-base font-bold hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
        >
          {isSubmitting ? 'Booking your design...' : 'Book my design'}
        </button>

        {errorMsg ? (
          <p role="alert" className="text-sm font-medium text-[#c0392b] dark:text-[#ff7b7b]">
            {errorMsg}
          </p>
        ) : null}
      </form>
    </section>
  );
}
