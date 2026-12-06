export type VorqivaEventName =
  | 'page_view'
  | 'tier_tap'
  | 'site_pick'
  | 'form_start'
  | 'form_submit';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
    gtag?: (cmd: string, eventName: string, params?: Record<string, unknown>) => void;
    plausible?: (eventName: string, options?: { props?: Record<string, unknown> }) => void;
  }
}

export function trackVorqivaEvent(
  eventName: VorqivaEventName,
  params: Record<string, unknown> = {},
): void {
  if (typeof window === 'undefined') return;
  const payload = {
    event: eventName,
    timestamp: new Date().toISOString(),
    ...params,
  };

  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push(payload);
  }
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
  if (typeof window.plausible === 'function') {
    window.plausible(eventName, { props: params });
  }

  window.dispatchEvent(new CustomEvent('vorqiva:analytics', { detail: payload }));
}
