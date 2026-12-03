import { neon } from '@neondatabase/serverless';

export interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  DATABASE_URL_READONLY?: string;
  GO_REDIRECT_MODE?: string;
  PUBLIC_INDEXING?: string;
}

const VALID_TYPES = new Set(['product', 'coupon', 'brand', 'post']);

export function buildOutboundUrl(rawUrl?: string | null, fallback?: string | null): string {
  for (const candidate of [rawUrl, fallback]) {
    if (!candidate) continue;
    const trimmed = candidate.trim();
    if (!trimmed || trimmed === '#') continue;
    try {
      const url = new URL(trimmed);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
      if (url.search) {
        const rawQuery = url.search.startsWith('?') ? url.search.slice(1) : url.search;
        const kept = rawQuery
          .split('&')
          .filter((p) => p.length > 0 && p.toLowerCase() !== 'utm_source=chatgpt.com');
        url.search = kept.length > 0 ? `?${kept.join('&')}` : '';
      }
      return url.toString();
    } catch {
      continue;
    }
  }
  return '';
}

async function resolveGoDestination(
  env: Env,
  type: string,
  idOrSlug: string
): Promise<string | null> {
  if (!env.DATABASE_URL_READONLY) return null;
  const sql = neon(env.DATABASE_URL_READONLY);
  const key = decodeURIComponent(idOrSlug);
  const isNumeric = /^\d+$/.test(key);

  if (type === 'product') {
    const rows = isNumeric
      ? await sql`SELECT affiliate_link FROM product WHERE id = ${Number(key)} AND is_active = true LIMIT 1`
      : await sql`SELECT affiliate_link FROM product WHERE slug = ${key} AND is_active = true LIMIT 1`;
    const dest = buildOutboundUrl(rows[0]?.affiliate_link as string | undefined);
    return dest || null;
  }

  if (type === 'coupon') {
    const rows = isNumeric
      ? await sql`SELECT c.affiliate_link, v.website_link FROM coupon c LEFT JOIN vender v ON c.vender_id = v.id WHERE c.id = ${Number(key)} AND c.is_active = true LIMIT 1`
      : await sql`SELECT c.affiliate_link, v.website_link FROM coupon c LEFT JOIN vender v ON c.vender_id = v.id WHERE c.slug = ${key} AND c.is_active = true LIMIT 1`;
    const dest = buildOutboundUrl(
      rows[0]?.affiliate_link as string | undefined,
      rows[0]?.website_link as string | undefined
    );
    return dest || null;
  }

  if (type === 'brand') {
    const rows = isNumeric
      ? await sql`SELECT website_link FROM vender WHERE id = ${Number(key)} AND is_active = true LIMIT 1`
      : await sql`SELECT website_link FROM vender WHERE slug = ${key} AND is_active = true LIMIT 1`;
    const dest = buildOutboundUrl(rows[0]?.website_link as string | undefined);
    return dest || null;
  }

  if (type === 'post') {
    const rows = isNumeric
      ? await sql`SELECT affiliate_link FROM review WHERE id = ${Number(key)} AND is_active = true LIMIT 1`
      : await sql`SELECT affiliate_link FROM review WHERE slug = ${key} AND is_active = true LIMIT 1`;
    const dest = buildOutboundUrl(rows[0]?.affiliate_link as string | undefined);
    return dest || null;
  }

  return null;
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const publicIndexing = env.PUBLIC_INDEXING === 'true';

    // Handle /go/<type>/<id> in Worker mode
    const goMatch = url.pathname.match(/^\/go\/([^/]+)\/([^/]+)\/?$/);
    if (goMatch && env.GO_REDIRECT_MODE !== 'static') {
      const [, type, id] = goMatch;
      if (!type || !id || !VALID_TYPES.has(type)) {
        return new Response('Invalid redirect target', { status: 404 });
      }

      const cache = caches.default;
      const cacheKey = new Request(url.toString(), { method: 'GET' });
      const cached = await cache.match(cacheKey);
      if (cached) {
        return cached;
      }

      const dest = await resolveGoDestination(env, type, id);
      if (!dest) {
        return new Response('Destination not found', { status: 404 });
      }

      const redirectRes = new Response(null, {
        status: 302,
        headers: {
          Location: dest,
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'public, max-age=60',
        },
      });
      ctx.waitUntil(cache.put(cacheKey, redirectRes.clone()));
      return redirectRes;
    }

    // Serve static assets
    const assetResponse = await env.ASSETS.fetch(request);
    if (publicIndexing) {
      return assetResponse;
    }

    const headers = new Headers(assetResponse.headers);
    headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};

export default worker;
