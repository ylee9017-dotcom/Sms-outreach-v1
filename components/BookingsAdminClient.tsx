'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  Calendar,
  CheckCircle2,
  Clock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedAdminUser,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
  testFirestoreConnection,
} from '@/lib/firebase-client';
import type { BookingStatus, EmailDeliveryStatus } from '@/lib/booking-slots';
import { VORQIVA_CONFIG } from '@/lib/vorqiva-config';

interface BookingRecord {
  id: string;
  bookingCode: string;
  name: string;
  phone: string;
  email: string;
  businessName: string;
  businessPhone: string;
  serviceAreas: string;
  timings: string;
  experience: string;
  teamCount: string;
  tier: string;
  site: string;
  selectedLabel: string;
  demoDate: string;
  demoTime: string;
  timezone: string;
  slotKey: string;
  notes: string;
  newsletter: boolean;
  status: BookingStatus;
  emailDeliveryStatus: EmailDeliveryStatus;
  createdAtLabel: string;
}

interface MailConfigInfo {
  mailConfigured: boolean;
  provider: 'resend' | 'smtp' | 'webhook' | 'none';
  notifyEmail: string;
}

const STATUS_FILTERS: Array<{ id: 'all' | BookingStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function BookingsAdminClient() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState('');
  const [showSetupHelp, setShowSetupHelp] = useState(false);
  const [analyticsEvents, setAnalyticsEvents] = useState<Array<Record<string, unknown>>>([]);
  const [isClearingTests, setIsClearingTests] = useState(false);

  const [mailInfo, setMailInfo] = useState<MailConfigInfo>({
    mailConfigured: false,
    provider: 'none',
    notifyEmail: VORQIVA_CONFIG.email,
  });

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/bookings')
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.ok) return;
        setMailInfo({
          mailConfigured: Boolean(data.mailConfigured),
          provider: data.provider || 'none',
          notifyEmail: data.notifyEmail || VORQIVA_CONFIG.email,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isAdmin = isAuthorizedAdminUser(user);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    const loadAnalytics = async () => {
      try {
        const analyticsQuery = query(
          collection(db, 'analyticsEvents'),
          orderBy('createdAt', 'desc'),
          limit(1000),
        );
        const snap = await getDocs(analyticsQuery);
        if (active) setAnalyticsEvents(snap.docs.map((item) => item.data() as Record<string, unknown>));
      } catch (error) {
        console.warn('Could not load analytics:', error);
      }
    };
    void loadAnalytics();
    return () => { active = false; };
  }, [authReady, isAdmin]);

  const fetchBookingsList = useCallback(async (): Promise<BookingRecord[]> => {
    try {
      const bookingsQuery = query(
        collection(db, 'bookings'),
        orderBy('createdAt', 'desc'),
        limit(50),
      );
      const snap = await getDocs(bookingsQuery);
      const items: BookingRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const ts = d.createdAt?.toDate ? d.createdAt.toDate() : null;
        items.push({
          id: docSnap.id,
          bookingCode: d.bookingCode || docSnap.id,
          name: d.name || '',
          phone: d.phone || '',
          email: d.email || '',
          businessName: d.businessName || '',
          businessPhone: d.businessPhone || '',
          serviceAreas: d.serviceAreas || '',
          timings: d.timings || '',
          experience: d.experience || '',
          teamCount: d.teamCount || '',
          tier: d.tier || 'budget',
          site: d.site || '',
          selectedLabel: d.selectedLabel || '',
          demoDate: d.demoDate || '',
          demoTime: d.demoTime || '',
          timezone: d.timezone || '',
          slotKey: d.slotKey || '',
          notes: d.notes || '',
          newsletter: Boolean(d.newsletter),
          status: (d.status as BookingStatus) || 'pending',
          emailDeliveryStatus: (d.emailDeliveryStatus as EmailDeliveryStatus) || 'pending',
          createdAtLabel: ts
            ? ts.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })
            : 'Just now',
        });
      });
      return items;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'bookings');
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!authReady || !isAdmin) return;
    setLoading(true);
    try {
      const items = await fetchBookingsList();
      setBookings(items);
    } finally {
      setLoading(false);
    }
  }, [authReady, isAdmin, fetchBookingsList]);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    let active = true;
    fetchBookingsList()
      .then((items) => {
        if (active) setBookings(items);
      })
      .catch((err) => {
        console.error(err);
      });
    return () => {
      active = false;
    };
  }, [authReady, isAdmin, fetchBookingsList]);

  async function handleSignIn() {
    setAuthError('');
    try {
      await signInAdminWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  }

  async function handleStatusChange(booking: BookingRecord, nextStatus: BookingStatus) {
    setUpdatingId(booking.id);
    setActionFeedback('');
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      // Release the slot lock if the booking is cancelled so another client can reserve it
      if (nextStatus === 'cancelled' && booking.slotKey) {
        batch.delete(doc(db, 'bookedSlots', booking.slotKey));
      }
      await batch.commit();
      setBookings((prev) =>
        prev.map((item) => (item.id === booking.id ? { ...item, status: nextStatus } : item)),
      );
      setActionFeedback(`Updated ${booking.bookingCode} to ${nextStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `bookings/${booking.id}`);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleResendEmail(booking: BookingRecord) {
    setResendingId(booking.id);
    setActionFeedback('');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not send email notification.');
      }
      const nextEmailStatus: EmailDeliveryStatus =
        data.emailStatus === 'sent' ? 'sent' : data.emailStatus === 'failed' ? 'failed' : 'not_configured';

      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', booking.id), {
        emailDeliveryStatus: nextEmailStatus,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id ? { ...item, emailDeliveryStatus: nextEmailStatus } : item,
        ),
      );

      if (nextEmailStatus === 'sent') {
        setActionFeedback(`Email alert sent to ${data.notifyEmail} for ${booking.bookingCode}.`);
      } else {
        setActionFeedback(
          `Mail server not configured yet — use "Open in Gmail" on ${booking.bookingCode} or add SMTP/Resend secrets.`,
        );
        setShowSetupHelp(true);
      }
    } catch (err) {
      setActionFeedback(err instanceof Error ? err.message : 'Failed to trigger email.');
    } finally {
      setResendingId(null);
    }
  }

  const counts = useMemo(() => {
    return {
      total: bookings.length,
      pending: bookings.filter((b) => b.status === 'pending').length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      completed: bookings.filter((b) => b.status === 'completed').length,
    };
  }, [bookings]);

  const analyticsSummary = useMemo(() => {
    const count = (eventName: string) => analyticsEvents.filter((event) => event.event === eventName).length;
    const uniqueVisitors = new Set(analyticsEvents.map((event) => String(event.visitorId || '')).filter(Boolean)).size;
    const sampleViews = new Map<string, number>();
    analyticsEvents.filter((event) => event.event === 'sample_view').forEach((event) => {
      const key = String(event.siteId || 'Unknown sample');
      sampleViews.set(key, (sampleViews.get(key) || 0) + 1);
    });
    return {
      pageViews: count('page_view'),
      visitors: uniqueVisitors,
      sampleViews: count('sample_view'),
      selections: count('site_pick'),
      formStarts: count('form_start'),
      formSubmits: count('form_submit'),
      topSamples: Array.from(sampleViews.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  }, [analyticsEvents]);

  async function handleClearTestBookings() {
    if (!window.confirm('Permanently delete ALL booking records and booked time slots? Analytics and admin accounts will be kept.')) return;
    setIsClearingTests(true);
    setActionFeedback('');
    try {
      const [bookingSnap, slotSnap] = await Promise.all([
        getDocs(collection(db, 'bookings')),
        getDocs(collection(db, 'bookedSlots')),
      ]);
      const refs = [...bookingSnap.docs, ...slotSnap.docs].map((item) => item.ref);
      for (let start = 0; start < refs.length; start += 450) {
        const batch = writeBatch(db);
        refs.slice(start, start + 450).forEach((ref) => batch.delete(ref));
        await batch.commit();
      }
      setBookings([]);
      setActionFeedback(`Deleted ${bookingSnap.size} test booking(s) and ${slotSnap.size} time slot(s). Analytics and admin accounts were preserved.`);
    } catch (error) {
      setActionFeedback(error instanceof Error ? error.message : 'Could not clear test bookings.');
    } finally {
      setIsClearingTests(false);
    }
  }

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.businessName.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, searchTerm]);

  if (!authReady) {
    return (
      <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-8 text-center text-sm text-[var(--vq-mute)]">
        Checking sign-in status...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-6 sm:p-8 max-w-lg mx-auto text-center space-y-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--vq-soft)] text-[var(--vq-brand)]">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-[var(--font-display)] text-xl font-extrabold text-[var(--vq-ink)]">
          Owner Booking Inbox
        </h2>
        <p className="text-sm text-[var(--vq-mute)]">
          Sign in with your Google account to view scheduled demo bookings, manage slots, and verify
          email notifications.
        </p>
        <button
          type="button"
          onClick={handleSignIn}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-sm font-bold hover:opacity-95 transition-opacity"
        >
          <span>Sign in with Google</span>
        </button>
        {authError ? (
          <p role="alert" className="text-xs font-medium text-[#c0392b] dark:text-[#ff7b7b]">
            {authError}
          </p>
        ) : null}
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-6 sm:p-8 max-w-lg mx-auto text-center space-y-4">
        <h2 className="font-[var(--font-display)] text-xl font-extrabold text-[var(--vq-ink)]">
          Owner Access Required
        </h2>
        <p className="text-sm text-[var(--vq-mute)]">
          Signed in as <strong className="text-[var(--vq-ink)]">{user.email}</strong>. Customer
          booking details are restricted to the agency owner account.
        </p>
        <button
          type="button"
          onClick={() => void signOutAdmin()}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-[10px] border-2 border-[var(--vq-line)] text-sm font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Owner Bar + Email Transport Status */}
      <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[var(--vq-ink)]">Email alerts to:</span>
            <span className="font-mono text-[var(--vq-brand)] font-semibold">
              {mailInfo.notifyEmail}
            </span>
            <span
              className={`font-bold ${
                mailInfo.mailConfigured ? 'text-[var(--vq-ok)]' : 'text-[var(--vq-mute)]'
              }`}
            >
              · {mailInfo.mailConfigured ? `Auto-send active (${mailInfo.provider})` : 'Setup needed for auto-send'}
            </span>
          </div>
          <p className="text-xs text-[var(--vq-mute)]">
            Signed in as {user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSetupHelp((v) => !v)}
            className="min-h-[38px] px-3 py-1.5 rounded-[9px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
          >
            {showSetupHelp ? 'Hide email setup' : 'Email setup'}
          </button>

          <button
            type="button"
            onClick={() => void handleClearTestBookings()}
            disabled={isClearingTests}
            className="min-h-[38px] px-3 py-1.5 rounded-[9px] border border-[#c0392b]/40 bg-[var(--vq-bg)] text-xs font-bold text-[#c0392b] disabled:opacity-50"
          >
            {isClearingTests ? 'Clearing...' : 'Clear test bookings & times'}
          </button>

          <button
            type="button"
            onClick={() => void loadBookings()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[9px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[9px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-semibold text-[var(--vq-mute)] hover:text-[var(--vq-ink)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Email Setup Instructions Panel */}
      {showSetupHelp ? (
        <div className="rounded-[14px] border border-[var(--vq-brand)]/35 bg-[var(--vq-soft)] p-4 sm:p-5 text-xs sm:text-sm space-y-2">
          <p className="font-bold text-[var(--vq-ink)]">
            Enable automatic background emails on every demo booking
          </p>
          <p className="text-[var(--vq-mute)]">
            Open AI Studio <strong>Settings → Secrets</strong> and add either Gmail SMTP or a Resend API key:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[var(--vq-ink)]">
            <li>
              <strong>Gmail App Password (fastest):</strong> set <code>SMTP_USER</code> (your Gmail) and{' '}
              <code>SMTP_PASS</code> (16-character Google App Password).
            </li>
            <li>
              <strong>Resend API:</strong> set <code>RESEND_API_KEY</code> and optionally <code>EMAIL_FROM</code>.
            </li>
            <li>
              <strong>Destination Email:</strong> set <code>BOOKING_NOTIFY_EMAIL</code> to your inbox
              (currently defaults to <code>{mailInfo.notifyEmail}</code>).
            </li>
          </ul>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[14px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4">
          <div className="text-xs font-semibold text-[var(--vq-mute)]">Total Bookings</div>
          <div className="mt-1 font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-ink)] tabular-nums">
            {counts.total}
          </div>
        </div>
        <div className="rounded-[14px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4">
          <div className="text-xs font-semibold text-[var(--vq-mute)]">Pending</div>
          <div className="mt-1 font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-brand)] tabular-nums">
            {counts.pending}
          </div>
        </div>
        <div className="rounded-[14px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4">
          <div className="text-xs font-semibold text-[var(--vq-mute)]">Confirmed</div>
          <div className="mt-1 font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-ok)] tabular-nums">
            {counts.confirmed}
          </div>
        </div>
        <div className="rounded-[14px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4">
          <div className="text-xs font-semibold text-[var(--vq-mute)]">Completed</div>
          <div className="mt-1 font-[var(--font-display)] text-2xl font-extrabold text-[var(--vq-ink)] tabular-nums">
            {counts.completed}
          </div>
        </div>
      </div>

      {/* Anonymous R&D Analytics */}
      <section className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-[var(--font-display)] text-lg font-extrabold text-[var(--vq-ink)]">Website R&D analytics</h2>
            <p className="text-xs text-[var(--vq-mute)]">Anonymous events stored in Firestore · latest 1,000 events</p>
          </div>
          <button type="button" onClick={() => window.location.reload()} className="text-xs font-bold text-[var(--vq-brand)]">Reload</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {[
            ['Page views', analyticsSummary.pageViews],
            ['Unique visitors', analyticsSummary.visitors],
            ['Sample previews', analyticsSummary.sampleViews],
            ['Design selections', analyticsSummary.selections],
            ['Form starts', analyticsSummary.formStarts],
            ['Form submits', analyticsSummary.formSubmits],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-[10px] bg-[var(--vq-bg)] border border-[var(--vq-line)] p-3">
              <div className="text-[11px] font-semibold text-[var(--vq-mute)]">{label}</div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-[var(--vq-ink)]">{value}</div>
            </div>
          ))}
        </div>
        <div>
          <h3 className="text-sm font-bold text-[var(--vq-ink)] mb-2">Most viewed samples</h3>
          {analyticsSummary.topSamples.length ? (
            <div className="space-y-2">
              {analyticsSummary.topSamples.map(([sample, views]) => (
                <div key={sample} className="flex items-center justify-between gap-3 text-xs">
                  <span className="truncate text-[var(--vq-ink)]">{sample}</span>
                  <strong className="tabular-nums text-[var(--vq-brand)]">{views} views</strong>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-[var(--vq-mute)]">No tracked sample views yet. New visits will appear here.</p>}
        </div>
      </section>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter bookings by status">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-[9px] border text-xs font-bold transition-colors ${
                  active
                    ? 'border-[var(--vq-brand)] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)]'
                    : 'border-[var(--vq-line)] bg-[var(--vq-card)] text-[var(--vq-mute)] hover:text-[var(--vq-ink)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="h-4 w-4 text-[var(--vq-mute)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, code, business..."
            aria-label="Search bookings"
            className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-[9px] border border-[var(--vq-line)] bg-[var(--vq-card)] text-xs text-[var(--vq-ink)] placeholder:text-[var(--vq-mute)] focus:outline-none focus:border-[var(--vq-brand)]"
          />
        </div>
      </div>

      {actionFeedback ? (
        <div
          role="status"
          className="rounded-[10px] border border-[var(--vq-brand)]/30 bg-[var(--vq-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--vq-ink)]"
        >
          {actionFeedback}
        </div>
      ) : null}

      {/* Bookings List */}
      {loading && bookings.length === 0 ? (
        <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-8 text-center text-sm text-[var(--vq-mute)]">
          Loading demo bookings...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[var(--vq-ink)]">No bookings match this view</p>
          <p className="text-xs text-[var(--vq-mute)]">
            New demo reservations submitted on the site will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => {
            const gmailSubject = `Demo Booking (${booking.bookingCode}): ${booking.businessName || booking.name}`;
            const gmailBody = [
              `Package: ${booking.selectedLabel}`,
              `Demo Slot: ${booking.demoDate} at ${booking.demoTime} (${booking.timezone})`,
              `Name: ${booking.name}`,
              `Phone: ${booking.phone}`,
              `Business: ${booking.businessName || '-'}`,
              `Business Phone: ${booking.businessPhone || booking.phone}`,
              `Email: ${booking.email || '-'}`,
              `Service Areas: ${booking.serviceAreas || '-'}`,
              `Timings: ${booking.timings || '-'}`,
              `Experience: ${booking.experience || '-'}`,
              `Team Members: ${booking.teamCount || '-'}`,
              `Notes: ${booking.notes || '-'}`,
            ].join('\n');
            const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
              mailInfo.notifyEmail,
            )}&su=${encodeURIComponent(gmailSubject)}&body=${encodeURIComponent(gmailBody)}`;

            return (
              <article
                key={booking.id}
                className="rounded-[16px] border border-[var(--vq-line)] bg-[var(--vq-card)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--vq-brand)]">
                        {booking.bookingCode}
                      </span>
                      <span className="text-xs text-[var(--vq-mute)]">· {booking.createdAtLabel}</span>
                      <span
                        className={`text-xs font-bold capitalize ${
                          booking.status === 'confirmed'
                            ? 'text-[var(--vq-ok)]'
                            : booking.status === 'cancelled'
                              ? 'text-[#c0392b] dark:text-[#ff7b7b]'
                              : booking.status === 'completed'
                                ? 'text-[var(--vq-mute)]'
                                : 'text-[var(--vq-brand)]'
                        }`}
                      >
                        · {booking.status}
                      </span>
                    </div>

                    <h3 className="font-[var(--font-display)] text-base sm:text-lg font-extrabold text-[var(--vq-ink)]">
                      {booking.name}
                      {booking.businessName ? ` — ${booking.businessName}` : ''}
                    </h3>
                    <p className="text-xs font-semibold text-[var(--vq-mute)]">
                      {booking.selectedLabel}
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-bold text-[var(--vq-ink)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--vq-brand)]" aria-hidden="true" />
                      <span>{booking.demoDate}</span>
                      <Clock className="h-3.5 w-3.5 text-[var(--vq-brand)] ml-1" aria-hidden="true" />
                      <span>{booking.demoTime}</span>
                    </div>
                    <div className="text-[var(--vq-mute)]">{booking.timezone}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--vq-line)] text-xs">
                  <div>
                    <span className="text-[var(--vq-mute)]">Phone:</span>{' '}
                    <a
                      href={`tel:${booking.phone.replace(/\D/g, '')}`}
                      className="font-mono font-semibold text-[var(--vq-ink)] hover:text-[var(--vq-brand)]"
                    >
                      {booking.phone}
                    </a>
                  </div>
                  <div>
                    <span className="text-[var(--vq-mute)]">Email:</span>{' '}
                    <span className="text-[var(--vq-ink)]">{booking.email || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[var(--vq-mute)]">Alert email:</span>{' '}
                    <span
                      className={
                        booking.emailDeliveryStatus === 'sent'
                          ? 'font-bold text-[var(--vq-ok)]'
                          : 'text-[var(--vq-mute)]'
                      }
                    >
                      {booking.emailDeliveryStatus === 'sent' ? 'Sent' : 'Manual / Pending'}
                    </span>
                  </div>
                  {booking.serviceAreas ? (
                    <div>
                      <span className="text-[var(--vq-mute)]">Areas:</span>{' '}
                      <span className="text-[var(--vq-ink)]">{booking.serviceAreas}</span>
                    </div>
                  ) : null}
                  {booking.timings ? (
                    <div>
                      <span className="text-[var(--vq-mute)]">Timings:</span>{' '}
                      <span className="text-[var(--vq-ink)]">{booking.timings}</span>
                    </div>
                  ) : null}
                  {booking.experience || booking.teamCount ? (
                    <div>
                      <span className="text-[var(--vq-mute)]">Team/Exp:</span>{' '}
                      <span className="text-[var(--vq-ink)]">
                        {[booking.experience, booking.teamCount].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                  ) : null}
                </div>

                {booking.notes ? (
                  <p className="text-xs text-[var(--vq-mute)] bg-[var(--vq-bg)] rounded-[8px] px-3 py-2 border border-[var(--vq-line)]">
                    Note: {booking.notes}
                  </p>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {booking.status === 'pending' ? (
                      <button
                        type="button"
                        disabled={updatingId === booking.id}
                        onClick={() => void handleStatusChange(booking, 'confirmed')}
                        className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-[8px] bg-[var(--vq-brand)] text-[var(--vq-brand-ink)] text-xs font-bold hover:opacity-95"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm</span>
                      </button>
                    ) : null}
                    {booking.status !== 'completed' && booking.status !== 'cancelled' ? (
                      <button
                        type="button"
                        disabled={updatingId === booking.id}
                        onClick={() => void handleStatusChange(booking, 'completed')}
                        className="min-h-[34px] px-3 py-1 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-bold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
                      >
                        Mark done
                      </button>
                    ) : null}
                    {booking.status !== 'cancelled' ? (
                      <button
                        type="button"
                        disabled={updatingId === booking.id}
                        onClick={() => void handleStatusChange(booking, 'cancelled')}
                        className="min-h-[34px] px-3 py-1 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-semibold text-[#c0392b] dark:text-[#ff7b7b] hover:border-[#c0392b]"
                      >
                        Cancel &amp; free slot
                      </button>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <a
                      href={`tel:${booking.phone.replace(/\D/g, '')}`}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-semibold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[var(--vq-brand)]" aria-hidden="true" />
                      <span>Call</span>
                    </a>

                    <button
                      type="button"
                      disabled={resendingId === booking.id}
                      onClick={() => void handleResendEmail(booking)}
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-semibold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
                    >
                      <Send className="h-3.5 w-3.5 text-[var(--vq-brand)]" aria-hidden="true" />
                      <span>{resendingId === booking.id ? 'Sending...' : 'Send alert'}</span>
                    </button>

                    <a
                      href={gmailUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-[8px] border border-[var(--vq-line)] bg-[var(--vq-bg)] text-xs font-semibold text-[var(--vq-ink)] hover:border-[var(--vq-brand)]"
                    >
                      <Mail className="h-3.5 w-3.5 text-[var(--vq-brand)]" aria-hidden="true" />
                      <span>Open in Gmail</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
