const INVALID_PLACEHOLDERS = new Set(['—', '-', '--', 'n/a', 'na', 'null', 'undefined', 'todo']);

/**
 * Removes leaked prompt/generator artifacts (e.g. `(SEO-Friendly*)`, `utm_source=chatgpt.com`)
 * and normalizes placeholder dashes/null strings to empty string or null.
 */
export function cleanText(input?: string | null): string {
  if (!input) return '';
  let text = String(input)
    .replace(/\(\s*seo-friendly[^)]*\)/gi, '')
    .replace(/([?&])utm_source=chatgpt\.com(&?)/gi, (_, p1: string, p2: string) =>
      p1 === '?' && p2 ? '?' : p1 === '&' && p2 ? '&' : ''
    )
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  if (INVALID_PLACEHOLDERS.has(text.toLowerCase())) {
    return '';
  }

  return text;
}

/**
 * Returns null if the cleaned string is empty or starts with `TODO`.
 */
export function cleanOptionalText(input?: string | null): string | null {
  const cleaned = cleanText(input);
  if (!cleaned) return null;
  if (/^todo\b/i.test(cleaned)) return null;
  return cleaned;
}

/**
 * Strips HTML tags into clean single-line text for summaries, cards, and JSON-LD.
 */
export function stripHtmlTags(html?: string | null): string {
  if (!html) return '';
  const withoutTags = html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  return cleanText(withoutTags);
}

/**
 * Sanitizes rich HTML for article rendering:
 * - Strips `<script>`, `<iframe>`, `on*` event attributes, and `javascript:` URIs.
 * - Cleans leaked `(SEO-Friendly*)` phrases and `utm_source=chatgpt.com`.
 * - Enforces `rel="sponsored nofollow noopener"` and `target="_blank"` on external links.
 */
export function sanitizeRichHtml(html?: string | null): string {
  if (!html) return '';
  let out = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/href\s*=\s*(["'])\s*javascript:[^"']*\1/gi, 'href="#"')
    .replace(/\(\s*seo-friendly[^)]*\)/gi, '')
    .replace(/([?&])utm_source=chatgpt\.com(&?)/gi, (_, p1: string, p2: string) =>
      p1 === '?' && p2 ? '?' : p1 === '&' && p2 ? '&' : ''
    )
    .replace(/<h1(\b[^>]*)>/gi, '<h2$1>')
    .replace(/<\/h1>/gi, '</h2>')
    .replace(/\s+(<\/)/g, '$1');

  // Enforce safe rel/target on outbound http(s) links inside editorial HTML
  out = out.replace(/<a\b([^>]*)>/gi, (full, attrs: string) => {
    if (!/href\s*=\s*["']https?:\/\//i.test(attrs)) {
      return full;
    }
    let cleanAttrs = attrs
      .replace(/\btarget\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\brel\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .trim();
    return `<a ${cleanAttrs} target="_blank" rel="sponsored nofollow noopener">`;
  });

  return out.trim();
}

/**
 * Checks whether an image path/URL is safe and non-placeholder.
 */
export function isValidImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/picsum\.photos/i.test(trimmed) || /placeholder/i.test(trimmed)) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getSafeImageUrl(url?: string | null, fallback = '/logo.png'): string {
  return isValidImageUrl(url) ? (url as string).trim() : fallback;
}
