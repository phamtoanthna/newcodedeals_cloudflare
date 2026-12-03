import type { Coupon } from './schemas';

const CURRENCY_SYMBOL_TO_ISO: Record<string, string> = {
  $: 'USD',
  US$: 'USD',
  USD: 'USD',
  '£': 'GBP',
  GBP: 'GBP',
  '€': 'EUR',
  EUR: 'EUR',
  CA$: 'CAD',
  CAD: 'CAD',
  A$: 'AUD',
  AUD: 'AUD',
  '¥': 'JPY',
  JPY: 'JPY',
};

/**
 * Resolves a currency symbol (`$`, `£`, `€`) or ISO code into a valid ISO 4217 currency code.
 */
export function resolveCurrencyCode(currency?: string | null, fallback = 'USD'): string {
  if (!currency) return fallback;
  const normalized = currency.trim().toUpperCase();
  if (CURRENCY_SYMBOL_TO_ISO[normalized]) {
    return CURRENCY_SYMBOL_TO_ISO[normalized];
  }
  if (/^[A-Z]{3}$/.test(normalized)) {
    return normalized;
  }
  return fallback;
}

/**
 * Formats a positive numeric price using `Intl.NumberFormat`.
 * Returns `null` when price is missing, zero, or invalid so UI never shows `$0` or `—`.
 */
export function formatPrice(
  amount?: number | null,
  currency?: string | null,
  locale = 'en-US'
): string | null {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }
  const isoCode = resolveCurrencyCode(currency);
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: isoCode,
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(amount);
  } catch {
    return `${isoCode} ${isWhole ? Math.round(amount) : amount.toFixed(2)}`;
  }
}

export interface ComputedSavings {
  price: number;
  compareAtPrice: number;
  savingsAmount: number;
  discountPercentage: number;
  formattedSavings: string;
}

/**
 * Computes consistent savings ONLY when both `price` and `compareAtPrice` exist
 * and `compareAtPrice > price`. Prevents fake or contradictory math.
 */
export function calculateConsistentSavings(
  price?: number | null,
  compareAtPrice?: number | null,
  currency?: string | null
): ComputedSavings | null {
  if (
    typeof price !== 'number' ||
    typeof compareAtPrice !== 'number' ||
    !Number.isFinite(price) ||
    !Number.isFinite(compareAtPrice) ||
    price <= 0 ||
    compareAtPrice <= price
  ) {
    return null;
  }

  const savingsAmount = Number((compareAtPrice - price).toFixed(2));
  const rawPct = Math.round((savingsAmount / compareAtPrice) * 100);
  if (rawPct <= 0 || rawPct > 95) {
    return null;
  }

  const formattedSavings = formatPrice(savingsAmount, currency);
  if (!formattedSavings) return null;

  return {
    price,
    compareAtPrice,
    savingsAmount,
    discountPercentage: rawPct,
    formattedSavings,
  };
}

/**
 * Formats a factual coupon discount badge (`20% OFF`, `$50 OFF`, `£50 OFF`).
 * Returns `null` if no valid positive discount exists.
 */
export function formatCouponDiscount(coupon: {
  discountType?: string;
  discountValue?: number;
  currency?: string;
}): string | null {
  const value = coupon.discountValue;
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  if (coupon.discountType === 'percent') {
    if (value > 95) return null;
    return `${Number.isInteger(value) ? value : value.toFixed(0)}% OFF`;
  }

  const formatted = formatPrice(value, coupon.currency || 'USD');
  return formatted ? `${formatted} OFF` : null;
}

/**
 * Formats an ISO/date string cleanly (`Mar 15, 2026`). Returns `null` if invalid.
 */
export function formatDisplayDate(rawDate?: string | null, locale = 'en-US'): string | null {
  if (!rawDate) return null;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

/**
 * Returns valid ISO-8601 date string if parseable, else undefined.
 */
export function toValidIsoDate(rawDate?: string | null): string | undefined {
  if (!rawDate) return undefined;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}
