import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';

export type VorqivaEventName =
  | 'page_view'
  | 'tier_view'
  | 'sample_view'
  | 'tier_tap'
  | 'site_pick'
  | 'sold_project_click'
  | 'booking_cta_click'
  | 'form_start'
  | 'form_submit';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (cmd: string, eventName: string, params?: Record<string, unknown>) => void;
    plausible?: (eventName: string, options?: { props?: Record<string, unknown> }) => void;
  }
}

function getVisitorId(): string {
  const key = 'vorqiva_visitor_id';
  try {
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'session-anonymous';
  }
}

export function trackVorqivaEvent(
  eventName: VorqivaEventName,
  params: Record<string, unknown> = {},
): void {
  if (typeof window === 'undefined') return;
  const safeParams = Object.fromEntries(
    Object.entries(params).filter(([key, value]) =>
      !/(name|email|phone|business|message|notes|address)/i.test(key) &&
      (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'),
    ),
  );
  const payload = {
    event: eventName,
    timestamp: new Date().toISOString(),
    visitorId: getVisitorId(),
    path: window.location.pathname,
    referrer: document.referrer.slice(0, 500),
    device: /mobile|android|iphone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
    ...safeParams,
  };

  void addDoc(collection(db, 'analyticsEvents'), {
    ...payload,
    createdAt: new Date(),
  }).catch((error) => {
    console.warn('Analytics event was not saved:', error);
  });

  if (Array.isArray(window.dataLayer)) window.dataLayer.push(payload);
  if (typeof window.gtag === 'function') window.gtag('event', eventName, safeParams);
  if (typeof window.plausible === 'function') window.plausible(eventName, { props: safeParams });
  window.dispatchEvent(new CustomEvent('vorqiva:analytics', { detail: payload }));
}
