export type TrackingEventName =
  | 'click_get_deal'
  | 'click_get_code'
  | 'copy_code'
  | 'view_item_list'
  | 'select_category_tab'
  | 'search'
  | 'search_offers'
  | 'finder_complete';

export interface TrackingPayload {
  brand?: string;
  category?: string;
  item_id?: string;
  item_name?: string;
  item_type?: 'product' | 'coupon' | 'brand' | 'post';
  page_type?: string;
  position?: number;
  destination?: string;
  search_term?: string;
  results_count?: number;
}

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * Pushes standardized telemetry events to `window.dataLayer` for GTM / GA4.
 * Safe no-op during SSR.
 */
export function trackEvent(event: TrackingEventName, payload: TrackingPayload): void {
  if (typeof window === 'undefined') return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event,
      ...payload,
    });
  } catch {
    // Ignore storage/telemetry errors gracefully
  }
}
