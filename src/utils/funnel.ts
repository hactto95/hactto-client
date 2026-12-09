export type FunnelEventName =
  | 'guest_preview_view'
  | 'guest_preview_login_click'
  | 'guest_preview_signup_click'
  | 'home_cta_click'
  | 'header_hon_badge_click'
  | 'event_payment_open'
  | 'event_payment_complete';

export interface FunnelEventRecord {
  event: FunnelEventName;
  page: string;
  meta?: Record<string, string | number | boolean>;
  timestamp: string;
}

const FUNNEL_STORAGE_KEY = 'hactto-funnel-events';
const MAX_STORED_EVENTS = 100;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackFunnelEvent(
  event: FunnelEventName,
  meta?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined') return;

  const record: FunnelEventRecord = {
    event,
    page: window.location.pathname,
    meta,
    timestamp: new Date().toISOString(),
  };

  try {
    const raw = sessionStorage.getItem(FUNNEL_STORAGE_KEY);
    const list: FunnelEventRecord[] = raw ? JSON.parse(raw) : [];
    list.push(record);
    if (list.length > MAX_STORED_EVENTS) {
      list.splice(0, list.length - MAX_STORED_EVENTS);
    }
    sessionStorage.setItem(FUNNEL_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota or private mode errors
  }

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', event, {
        page_path: record.page,
        ...meta,
      });
    }
  } catch {
    // Ignore analytics hook errors
  }
}
