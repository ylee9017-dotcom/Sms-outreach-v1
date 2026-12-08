'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Mail,
  Phone,
} from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { VORQIVA_CONFIG, type SampleSite, type TierId } from '@/lib/vorqiva-config';
import {
  buildClaimPayload,
  formatPhoneNumber,
  isValidUSPhone,
  type ClaimSubmissionPayload,
} from '@/lib/vorqiva-logic';
import {
  DEMO_TIMEZONES,
  DEMO_TIME_SLOTS,
  generateBookingCode,
  generateBookingId,
  getUpcomingDemoDates,
  isValidEmailAddress,
  toSlotKey,
  type DemoDateOption,
  type EmailDeliveryStatus,
} from '@/lib/booking-slots';
import {
  db,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '@/lib/firebase-client';
import { trackVorqivaEvent } from '@/lib/vorqiva-analytics';

export type PickedSelection =
  | {
      kind: 'design';
      slotId: string;
      tier: TierId;
      designNumber: number;
      label: string;
      price: string;
      regularPrice?: string;
      savings?: number;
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
const EMPTY_DATES: DemoDateOption[] = [];
let cachedClientDates: DemoDateOption[] | null = null;

function subscribeDatesNoop() {
  return () => {};
}

function getClientDatesSnapshot(): DemoDateOption[] {
  if (!cachedClientDates) {
    cachedClientDates = getUpcomingDemoDates(new Date(), 8);
  }
  return cachedClientDates;
}

function getServerDatesSnapshot(): DemoDateOption[] {
  return EMPTY_DATES;
}

export function BookingFormCard({ selection, onResetSelection }: BookingFormCardProps) {
  const upcomingDates = useSyncExternalStore(
    subscribeDatesNoop,
    getClientDatesSnapshot,
    getServerDatesSnapshot,
  );

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceAreas, setServiceAreas] = useState('');
  const [timings, setTimings] = useState('');
  const [experience, setExperience] = useState('');
  const [teamCount, setTeamCount] = useState('');
  const [notes, setNotes] = useState('');
  const [showOpsFields, setShowOpsFields] = useState(false);
  const [newsletter, setNewsletter] = useState(true);

  const [selectedDemoDate, setSelectedDemoDate] = useState<string>('');
  const activeDemoDate = selectedDemoDate || upcomingDates[0]?.dateIso || '';
  const [demoTime, setDemoTime] = useState<string>(DEMO_TIME_SLOTS[1]);
  const [timezone, setTimezone] = useState<string>(DEMO_TIMEZONES[0]);
  const [bookedSlotKeys, setBookedSlotKeys] = useState<Set<string>>(() => new Set());
  const [slotsLoading, setSlotsLoading] = useState(true);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<{
    payload: ClaimSubmissionPayload;
    emailStatus: EmailDeliveryStatus;
    notifyEmail: string;
    mailtoUrl: string;
    gmailComposeUrl: string;
  } | null>(null);

  const quickPreviewRef = useRef<HTMLDivElement | null>(null);
  const formStartedRef = useRef(false);
  const [quickPreviewScale, setQuickPreviewScale] = useState(0.25);

  const selectedSite = selection?.kind === 'design' ? selection.site : null;

  useEffect(() => {
    let active = true;
    async function loadBookedSlots() {
      await testFirestoreConnection();
      try {
        const slotsQuery = query(
          collection(db, 'bookedSlots'),
          where('status', 'in', ['booked', 'blocked']),
          limit(100),
        );
        const snap = await getDocs(slotsQuery);
        if (!active) return;
        const keys = new Set<string>();
        snap.forEach((docSnap) => {
          keys.add(docSnap.id);
        });
        setBookedSlotKeys(keys);

        // If default selected time slot is already booked, pick the first available one
        const firstDate = getClientDatesSnapshot()[0]?.dateIso ?? '';
        const currentKey = firstDate ? toSlotKey(firstDate, DEMO_TIME_SLOTS[1]) : '';
        if (currentKey && keys.has(currentKey)) {
          const openSlot = DEMO_TIME_SLOTS.find((slot) => !keys.has(toSlotKey(firstDate, slot)));
          if (openSlot) {
            setDemoTime(openSlot);
          }
        }
      } catch (err) {
        if (active) {
          console.error('Could not load slot availability:', err);
        }
      } finally {
        if (active) setSlotsLoading(false);
      }
    }
    void loadBookedSlots();
    return () => {
      active = false;
    };
  }, []);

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

  function handleDateSelect(nextDateIso: string) {
    setSelectedDemoDate(nextDateIso);
    const currentKey = toSlotKey(nextDateIso, demoTime);
    if (bookedSlotKeys.has(currentKey)) {
      const firstFree = DEMO_TIME_SLOTS.find((slot) => !bookedSlotKeys.has(toSlotKey(nextDateIso, slot)));
      setDemoTime(firstFree ?? '');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    if (!selection) {
      setErrorMsg('Please pick a design first.');
      return;
    }
    if (!activeDemoDate || !demoTime) {
      setErrorMsg('Please choose an available demo date and time slot.');
      return;
    }
    const chosenSlotKey = toSlotKey(activeDemoDate, demoTime);
    if (bookedSlotKeys.has(chosenSlotKey)) {
      setErrorMsg('That demo slot was just booked. Please choose another available time.');
      return;
    }
    if (name.trim().length < 2) {
      setErrorMsg('Please enter your name.');
      return;
    }
    if (!isValidUSPhone(phone)) {
      setErrorMsg('Please enter a valid 10-digit US phone number.');
      return;
    }
    if (email.trim() && !isValidEmailAddress(email)) {
      setErrorMsg('Please enter a valid email address or leave it blank.');
      return;
    }

    const tierObj =
      selection.kind === 'custom'
        ? { id: 'custom' as const, label: selection.label }
        : VORQIVA_CONFIG.tiers[selection.tier];

    const bookingId = generateBookingId();
    const bookingCode = generateBookingCode();

    const payload = buildClaimPayload({
      bookingId,
      bookingCode,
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
      demoDate: activeDemoDate,
      demoTime,
      timezone,
      slotKey: chosenSlotKey,
      notes: notes.trim(),
      newsletter,
    });

    setIsSubmitting(true);
    try {
      // 1. Dispatch server email alert and obtain fallback links
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const apiData = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(apiData.error || 'Submission failed. Please try again.');
      }

      const emailDeliveryStatus: EmailDeliveryStatus =
        apiData.emailStatus === 'sent' ||
        apiData.emailStatus === 'not_configured' ||
        apiData.emailStatus === 'failed'
          ? apiData.emailStatus
          : 'pending';

      // 2. Atomically lock the slot and record the booking in Firestore
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'bookedSlots', chosenSlotKey), {
          date: activeDemoDate,
          timeSlot: demoTime,
          status: 'booked',
          bookingId,
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'bookings', bookingId), {
          bookingCode,
          name: payload.name,
          phone: payload.phone,
          email: payload.email ?? '',
          businessName: payload.businessName ?? '',
          businessPhone: payload.businessPhone ?? payload.phone,
          serviceAreas: payload.serviceAreas ?? '',
          timings: payload.timings ?? '',
          experience: payload.experience ?? '',
          teamCount: payload.teamCount ?? '',
          tier: payload.tier,
          site: payload.site,
          selectedLabel: payload.selectedLabel ?? `${selection.label} (${selection.price})`,
          demoDate: activeDemoDate,
          demoTime,
          timezone,
          slotKey: chosenSlotKey,
          notes: payload.notes ?? '',
          newsletter: payload.newsletter,
          status: 'pending',
          emailDeliveryStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.WRITE, `bookings/${bookingId}`);
      }

      setBookedSlotKeys((prev) => {
        const next = new Set(prev);
        next.add(chosenSlotKey);
        return next;
      });

      setSubmittedData({
        payload,
        emailStatus: emailDeliveryStatus,
        notifyEmail: typeof apiData.notifyEmail === 'string' ? apiData.notifyEmail : VORQIVA_CONFIG.email,
        mailtoUrl: typeof apiData.mailtoUrl === 'string' ? apiData.mailtoUrl : '#',
        gmailComposeUrl:
          typeof apiData.gmailComposeUrl === 'string' ? apiData.gmailComposeUrl : '#',
      });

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
    const { payload, emailStatus, notifyEmail, mailtoUrl, gmailComposeUrl } = submittedData;
    const selectedDateMeta = upcomingDates.find((d) => d.dateIso === payload.demoDate);

    return (
      <section
        id="form"
        className="scroll-mt-20 rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-5 sm:p-7"
      >
        <div className="text-center py-3 space-y-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vq-soft)] text-[var(--vq-ok)]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="font-mono text-xs font-bold tracking-wider uppercase text-[var(--vq-brand)]">
            Booking {payload.bookingCode}
          </p>
          <h2 className="font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-ink)]">
            You&apos;re booked!
          </h2>
          <p className="text-sm sm:text-base text-[var(--vq-mute)] max-w-md mx-auto">
            Your demo is scheduled for{' '}
            <strong className="text-[var(--vq-ink)]">
              {selectedDateMeta ? selectedDateMeta.fullLabel : payload.demoDate} at{' '}
              {payload.demoTime}
            </strong>{' '}
            and we&apos;ll reach out to{' '}
            <strong className="text-[var(--vq-ink)] font-mono tabular-nums">{payload.phone}</strong>.
          </p>

          <div
            className={`max-w-md mx-auto rounded-[10px] px-3.5 py-2.5 text-xs border ${
              emailStatus === 'sent'
                ? 'border-[var(--vq-ok)]/30 bg-[var(--vq-ok)]/10 text-[var(--vq-ink)]'
                : 'border-[var(--vq-line)] bg-[var(--vq-soft)] text-[var(--vq-mute)]'
            }`}
          >
            {emailStatus === 'sent' ? (
              <span>
                Email notification sent automatically to{' '}
                <strong className="text-[var(--vq-ink)]">{notifyEmail}</strong>.
              </span>
            ) : (
              <span>
                Booking saved to our schedule. Use the button below to open a pre-filled email copy to{' '}
                <strong className="text-[var(--vq-ink)]">{notifyEmail}</strong> if needed.
              </span>
            )}
          </div>

          <div className="mt-4 rounded-[12px] border border-[var(--vq-line)] bg-[var(--vq-bg)] p-4 text-left text-xs space-y-1.5 max-w-md mx-auto">
            {payload.selectedLabel ? (
              <div>
                <span className="text-[var(--vq-mute)]">Selected:</span>{' '}
                <strong className="text-[var(--vq-ink)]">{payload.selectedLabel}</strong>
              </div>
            ) : null}
            <div>
              <span className="text-[var(--vq-mute)]">Demo slot:</span>{' '}
              <strong className="text-[var(--vq-ink)]">
                {payload.demoDate} · {payload.demoTime} ({payload.timezone})
              </strong>
            </div>
            <div>
              <span className="text-[var(--vq-mute)]">Name:</span>{' '}
              <span className="text-[var(--vq-ink)]">{payload.name}</span>
            </div>
            {payload.businessName ? (
              <div>
                <span className="text-[var(--vq-mute)]">Business:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.businessName}</span>
              </div>
            ) : null}
            {payload.businessPhone ? (
              <div>
                <span className="text-[var(--vq-mute)]">Business Phone:</span>{' '}
                <span className="text-[var(--vq-ink)] font-mono tabular-nums">
                  {payload.businessPhone}
                </span>
              </div>
            ) : null}
            {payload.email ? (
              <div>
                <span className="text-[var(--vq-mute)]">Email:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.email}</span>
              </div>
            ) : null}
            {payload.serviceAreas ? (
              <div>
                <span className="text-[var(--vq-mute)]">Service Areas:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.serviceAreas}</span>
              </div>
            ) : null}
            {payload.timings ? (
              <div>
                <span className="text-[var(--vq-mute)]">Timings:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.timings}</span>
              </div>
            ) : null}
            {payload.experience ? (
              <div>
                <span className="text-[var(--vq-mute)]">Experience:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.experience}</span>
              </div>
            ) : null}
            {payload.teamCount ? (
              <div>
                <span className="text-[var(--vq-mute)]">Team Members:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.teamCount}</span>
              </div>
            ) : null}
            {payload.notes ? (
              <div>
                <span className="text-[var(--vq-mute)]">Notes:</span>{' '}
                <span className="text-[var(--vq-ink)]">{payload.notes}</span>
              </div>
            ) : null}
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-2.5 max-w-md mx-auto">
            <a
              href={VORQIVA_CONFIG.phoneHref}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] border-2 border-[var(--vq-brand)] text-[var(--vq-brand)] text-sm font-bold hover:bg-[var(--vq-soft)] transition-colors whitespace-nowrap"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>{VORQIVA_CONFIG.phoneDisplay}</span>
            </a>

            <a
              href={gmailComposeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 text-[var(--vq-brand)]" aria-hidden="true" />
              <span>Open in Gmail</span>
            </a>

            <a
              href={mailtoUrl}
              className="text-xs font-bold text-[var(--vq-brand)] hover:underline px-3 py-2"
            >
              Email app copy
            </a>

            <button
              type="button"
              onClick={() => {
                setSubmittedData(null);
                onResetSelection?.();
              }}
              className="text-xs font-semibold text-[var(--vq-mute)] hover:text-[var(--vq-ink)] px-2 py-2"
            >
              Book another demo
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
        Book your live demo
      </h2>

      <p className="mt-1 text-sm sm:text-[15px] text-[var(--vq-mute)] mb-4">
        {selection ? (
          <>
            You picked:{' '}
            <strong className="text-[var(--vq-ink)]">
              {selection.label} ({selection.price})
            </strong>
            {selection.kind === 'design' && selection.regularPrice ? (
              <>
                {' '}
                <span className="text-xs text-[var(--vq-lock)] line-through tabular-nums">
                  {selection.regularPrice}
                </span>
                {selection.savings ? (
                  <span className="ml-1.5 text-xs font-bold text-[var(--vq-ok)] tabular-nums">
                    Christmas Discount · Save ${selection.savings}
                  </span>
                ) : null}
              </>
            ) : null}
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

      <form
        onSubmit={handleSubmit}
        onFocusCapture={() => {
          if (!formStartedRef.current) {
            formStartedRef.current = true;
            trackVorqivaEvent('form_start', { tierId: selection?.kind === 'design' ? selection.tier : 'custom' });
          }
        }}
        noValidate
        className="space-y-4"
      >
        {/* Demo Date & Time Slot Scheduler */}
        <div className="rounded-[12px] border border-[var(--vq-line)] bg-[var(--vq-bg)] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--vq-ink)]">
              <Calendar className="h-4 w-4 text-[var(--vq-brand)]" aria-hidden="true" />
              <span>Pick demo day &amp; time</span>
            </span>

            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--vq-mute)]">
              <span className="sr-only">Timezone</span>
              <select
                aria-label="Timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-card)] px-2 py-1 text-xs font-semibold text-[var(--vq-ink)] focus:outline-none focus:border-[var(--vq-brand)]"
              >
                {DEMO_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5" role="group" aria-label="Demo date">
            {upcomingDates.length === 0
              ? Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    aria-hidden="true"
                    className="py-2 px-1.5 rounded-[9px] border-2 border-[var(--vq-line)] bg-[var(--vq-card)] text-center opacity-50"
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wide opacity-0">
                      ---
                    </span>
                    <span className="block text-xs font-extrabold whitespace-nowrap opacity-0">
                      ---
                    </span>
                  </div>
                ))
              : upcomingDates.map((d) => {
                  const active = activeDemoDate === d.dateIso;
                  return (
                    <button
                      key={d.dateIso}
                      type="button"
                      onClick={() => handleDateSelect(d.dateIso)}
                      aria-pressed={active}
                      className={`py-2 px-1.5 rounded-[9px] border-2 text-center transition-all ${
                        active
                          ? 'border-[var(--vq-brand)] bg-[var(--vq-soft)] text-[var(--vq-brand)]'
                          : 'border-[var(--vq-line)] bg-[var(--vq-card)] text-[var(--vq-ink)] hover:border-[var(--vq-brand)]/60'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wide opacity-75">
                        {d.dayShort}
                      </span>
                      <span className="block text-xs font-extrabold whitespace-nowrap">
                        {d.dateShort}
                      </span>
                    </button>
                  );
                })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--vq-mute)]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Available times (15-min live walkthrough)</span>
              </span>
              {slotsLoading ? <span>Checking open slots...</span> : null}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" role="group" aria-label="Demo time slot">
              {DEMO_TIME_SLOTS.map((slot) => {
                const slotKey = activeDemoDate ? toSlotKey(activeDemoDate, slot) : '';
                const isTaken = slotKey ? bookedSlotKeys.has(slotKey) : false;
                const active = demoTime === slot && !isTaken;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={isTaken}
                    onClick={() => setDemoTime(slot)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-2 py-1.5 rounded-[9px] border-2 text-xs font-bold transition-all whitespace-nowrap ${
                      isTaken
                        ? 'border-[var(--vq-line)] bg-[var(--vq-bg)] text-[var(--vq-lock)] line-through cursor-not-allowed opacity-60'
                        : active
                          ? 'border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)]'
                          : 'border-[var(--vq-line)] bg-[var(--vq-card)] text-[var(--vq-ink)] hover:border-[var(--vq-brand)]/60'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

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

              <div className="sm:col-span-2">
                <label htmlFor="book-notes" className="block text-xs font-semibold text-[var(--vq-ink)] mb-1">
                  Notes for your demo
                </label>
                <input
                  id="book-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any specific features, colors, or questions?"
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
          {isSubmitting ? 'Booking your demo...' : 'Book my design'}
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
