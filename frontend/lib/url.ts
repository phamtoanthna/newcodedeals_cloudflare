const TRACKING_PARAMS_TO_STRIP = new Set(['utm_source=chatgpt.com']);

/**
 * Normalizes an outbound merchant URL:
 * - Validates http/https protocol (falls back cleanly if empty or `#`).
 * - Strips ONLY explicitly disallowed non-affiliate query params (`utm_source=chatgpt.com`).
 * - Preserves every affiliate query parameter (`ref=`, `sca_ref=`, `utm_*`, etc.) untouched in order.
 */
export function buildOutboundUrl(rawUrl?: string | null, fallbackUrl?: string | null): string {
  const candidates = [rawUrl, fallbackUrl];

  for (const candidate of candidates) {
    if (!candidate) continue;
    const trimmed = candidate.trim();
    if (!trimmed || trimmed === '#') continue;

    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;

      if (url.search) {
        const rawQuery = url.search.startsWith('?') ? url.search.slice(1) : url.search;
        const keptParts = rawQuery
          .split('&')
          .filter((part) => part.length > 0 && !TRACKING_PARAMS_TO_STRIP.has(part.toLowerCase()));
        url.search = keptParts.length > 0 ? `?${keptParts.join('&')}` : '';
      }

      return url.toString();
    } catch {
      continue;
    }
  }

  return '';
}

/**
 * Returns the internal affiliate redirect path `/go/[type]/[id]`.
 */
export function buildGoPath(
  type: 'product' | 'coupon' | 'brand' | 'post',
  idOrSlug: string
): string {
  return `/go/${encodeURIComponent(type)}/${encodeURIComponent(idOrSlug)}`;
}

/**
 * Safely extracts hostname without `www.` for clean UI attribution.
 */
export function getHostname(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

/**
 * Checks whether an href points to an internal route.
 */
export function isInternalHref(href?: string | null): boolean {
  if (!href) return false;
  return href.startsWith('/') || href.startsWith('#');
}
