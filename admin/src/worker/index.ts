import { neon } from '@neondatabase/serverless';
import {
  signSessionToken,
  verifyCloudflareAccessJwt,
  verifyPassword,
  verifySessionToken,
  type SessionUser,
} from './auth';
import { LoginPayloadSchema, WHITELISTED_ENTITIES, sanitizeHtmlServer } from './entities';

export interface Env {
  ASSETS: { fetch: (req: Request) => Promise<Response> };
  MEDIA_BUCKET: {
    put: (key: string, value: ArrayBuffer | ReadableStream, opts?: { httpMetadata?: { contentType?: string; cacheControl?: string } }) => Promise<void>;
  };
  DATABASE_URL: string;
  SESSION_SECRET: string;
  REBUILD_HOOK_URL?: string;
  REBUILD_HOOK_TOKEN?: string;
  REBUILD_DEBOUNCE_MINUTES?: string;
  R2_PUBLIC_BASE_URL?: string;
  CF_ACCESS_TEAM_DOMAIN?: string;
  CF_ACCESS_AUD?: string;
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extraHeaders,
    },
  });
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k) out[k] = decodeURIComponent(v.join('='));
  }
  return out;
}

async function authenticate(request: Request, env: Env): Promise<SessionUser | null> {
  const cookies = parseCookies(request.headers.get('cookie'));
  if (cookies['ncd_session'] && env.SESSION_SECRET) {
    const session = await verifySessionToken(cookies['ncd_session'], env.SESSION_SECRET);
    if (session) return session;
  }

  const accessJwt = request.headers.get('cf-access-jwt-assertion');
  if (accessJwt) {
    const verified = await verifyCloudflareAccessJwt(
      accessJwt,
      env.CF_ACCESS_TEAM_DOMAIN,
      env.CF_ACCESS_AUD
    );
    if (verified) {
      return { id: 0, username: verified.email, role: 'admin' };
    }
  }
  return null;
}

function checkCsrf(request: Request): boolean {
  if (request.method === 'GET' || request.method === 'HEAD') return true;
  const cookies = parseCookies(request.headers.get('cookie'));
  const headerToken = request.headers.get('x-csrf-token');
  if (cookies['ncd_csrf'] && headerToken && cookies['ncd_csrf'] === headerToken) {
    return true;
  }
  const origin = request.headers.get('origin');
  const reqOrigin = new URL(request.url).origin;
  return Boolean(origin && origin === reqOrigin);
}

const worker = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      const asset = await env.ASSETS.fetch(request);
      const h = new Headers(asset.headers);
      h.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(asset.body, { status: asset.status, headers: h });
    }

    if (!env.DATABASE_URL || !env.SESSION_SECRET) {
      return json({ error: 'Server secrets DATABASE_URL / SESSION_SECRET not configured' }, 500);
    }

    const sql = neon(env.DATABASE_URL);

    // 1. Auth routes
    if (pathname === '/api/auth/login' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const parsed = LoginPayloadSchema.safeParse(body);
      if (!parsed.success) return json({ error: 'Invalid credentials format' }, 400);

      const ip = request.headers.get('cf-connecting-ip') || '0.0.0.0';
      const { username, password } = parsed.data;

      const attempts = await sql`SELECT failed_count, locked_until FROM login_attempts WHERE ip_address = ${ip} AND username = ${username} LIMIT 1`;
      if (attempts[0]?.locked_until && new Date(String(attempts[0].locked_until)) > new Date()) {
        return json({ error: 'Too many failed attempts. Try again later.' }, 429);
      }

      const users = await sql`SELECT id, username, password_hash, role, is_active FROM "user" WHERE (username = ${username} OR email = ${username}) LIMIT 1`;
      const user = users[0] as { id: number; username: string; password_hash: string; role: string; is_active: boolean } | undefined;

      const check = user && user.is_active ? await verifyPassword(password, user.password_hash) : { valid: false, needsUpgrade: false };
      if (!user || !check.valid) {
        await sql`
          INSERT INTO login_attempts (ip_address, username, failed_count, first_failed_at, locked_until)
          VALUES (${ip}, ${username}, 1, NOW(), NULL)
          ON CONFLICT DO NOTHING
        `.catch(() => {});
        return json({ error: 'Invalid username or password' }, 401);
      }

      const role = user.role === 'admin' ? 'admin' : 'editor';
      const token = await signSessionToken({ id: user.id, username: user.username, role }, env.SESSION_SECRET);
      const csrf = crypto.randomUUID();
      const headers = new Headers({
        'Content-Type': 'application/json',
        'X-Robots-Tag': 'noindex, nofollow',
      });
      headers.append('Set-Cookie', `ncd_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`);
      headers.append('Set-Cookie', `ncd_csrf=${csrf}; Secure; SameSite=Strict; Path=/; Max-Age=43200`);
      return new Response(JSON.stringify({ user: { id: user.id, username: user.username, role }, csrfToken: csrf }), { status: 200, headers });
    }

    if (pathname === '/api/auth/logout' && request.method === 'POST') {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      headers.append('Set-Cookie', 'ncd_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0');
      headers.append('Set-Cookie', 'ncd_csrf=; Secure; SameSite=Strict; Path=/; Max-Age=0');
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
    }

    if (pathname === '/api/auth/me' && request.method === 'GET') {
      const user = await authenticate(request, env);
      if (!user) return json({ error: 'Unauthorized' }, 401);
      return json({ user });
    }

    // All /api/admin/* require authenticated session + CSRF check on mutations
    const user = await authenticate(request, env);
    if (!user) return json({ error: 'Unauthorized' }, 401);
    if (!checkCsrf(request)) return json({ error: 'CSRF validation failed' }, 403);

    if (pathname === '/api/admin/dashboard' && request.method === 'GET') {
      const [cats, vends, prods, coups, revs, builds] = await Promise.all([
        sql`SELECT COUNT(*)::int AS c FROM categorys WHERE is_active = true`,
        sql`SELECT COUNT(*)::int AS c FROM vender WHERE is_active = true`,
        sql`SELECT COUNT(*)::int AS c FROM product WHERE is_active = true`,
        sql`SELECT COUNT(*)::int AS c FROM coupon WHERE is_active = true`,
        sql`SELECT COUNT(*)::int AS c FROM review WHERE is_active = true`,
        sql`SELECT COUNT(*)::int AS c FROM rebuild_jobs WHERE triggered_at >= date_trunc('month', NOW())`.catch(() => [{ c: 0 }]),
      ]);
      return json({
        counts: {
          categories: cats[0]?.c ?? 0,
          vendors: vends[0]?.c ?? 0,
          products: prods[0]?.c ?? 0,
          coupons: coups[0]?.c ?? 0,
          reviews: revs[0]?.c ?? 0,
        },
        monthlyBuilds: builds[0]?.c ?? 0,
        monthlyBuildLimit: 500,
      });
    }

    if (pathname === '/api/admin/audit-log' && request.method === 'GET') {
      const rows = await sql`SELECT id, user_id, action, table_name, record_id, created_at FROM audit_log ORDER BY id DESC LIMIT 50`;
      return json({ items: rows });
    }

    if (pathname === '/api/admin/upload' && request.method === 'POST') {
      const form = await request.formData();
      const entity = String(form.get('entity') || 'general').replace(/[^a-z0-9_-]/gi, '');
      const slug = String(form.get('slug') || 'item').replace(/[^a-z0-9_-]/gi, '');
      const rand = crypto.randomUUID().slice(0, 8);
      const base = (env.R2_PUBLIC_BASE_URL || '').replace(/\/+$/, '');
      const urls: Record<string, string> = {};

      for (const variant of ['original', '480w', '960w', '1600w']) {
        const file = form.get(variant) as File | null;
        if (!file) continue;
        if (file.size > 3 * 1024 * 1024) {
          return json({ error: `${variant} exceeds 3 MB limit` }, 400);
        }
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
          return json({ error: `Unsupported type ${file.type}` }, 400);
        }
        const safeName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]/gi, '-').toLowerCase() || 'image';
        const key = `${entity}/${slug}/${safeName}-${rand}-${variant}.webp`;
        await env.MEDIA_BUCKET.put(key, await file.arrayBuffer(), {
          httpMetadata: {
            contentType: file.type,
            cacheControl: 'public, max-age=31536000, immutable',
          },
        });
        urls[variant] = base ? `${base}/${key}` : `/${key}`;
      }
      return json({ urls });
    }

    if (pathname === '/api/admin/publish' && request.method === 'POST') {
      const debounceMin = Number.parseInt(env.REBUILD_DEBOUNCE_MINUTES || '5', 10) || 5;
      const recent = await sql`SELECT id, triggered_at FROM rebuild_jobs WHERE triggered_at > NOW() - (${debounceMin} * INTERVAL '1 minute') ORDER BY id DESC LIMIT 1`.catch(() => []);
      if (recent[0]) {
        return json({ status: 'debounced', message: `Rebuild already triggered within ${debounceMin} minutes.` });
      }
      await sql`INSERT INTO rebuild_jobs (requested_by, status) VALUES (${user.id || null}, 'queued')`.catch(() => {});
      if (env.REBUILD_HOOK_URL) {
        await fetch(env.REBUILD_HOOK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(env.REBUILD_HOOK_TOKEN ? { Authorization: `Bearer ${env.REBUILD_HOOK_TOKEN}` } : {}),
          },
          body: JSON.stringify({ ref: 'cloudflare-test' }),
        }).catch(() => {});
      }
      return json({ status: 'queued' });
    }

    // Generic whitelisted entity CRUD: /api/admin/:entity and /api/admin/:entity/:id
    const entityMatch = pathname.match(/^\/api\/admin\/([a-z_]+)(?:\/(\d+))?$/);
    if (entityMatch) {
      const [, entityKey, idStr] = entityMatch;
      const cfg = entityKey ? WHITELISTED_ENTITIES[entityKey] : undefined;
      if (!cfg) return json({ error: 'Unknown entity' }, 404);

      if (request.method === 'GET' && !idStr) {
        const rows = await sql(`SELECT * FROM "${cfg.table}" ORDER BY ${cfg.orderBy} LIMIT 200`);
        const sanitized = rows.map((r: Record<string, unknown>) => {
          if ('password_hash' in r) {
            const copy = { ...r };
            delete copy['password_hash'];
            return copy;
          }
          return r;
        });
        return json({ items: sanitized });
      }

      if (request.method === 'POST' && !idStr) {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const cols = cfg.columns.filter((c) => body[c] !== undefined);
        if (cols.length === 0) return json({ error: 'No valid columns provided' }, 400);
        const vals = cols.map((c) => (c === 'content' && typeof body[c] === 'string' ? sanitizeHtmlServer(body[c] as string) : body[c]));
        const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
        const colSql = cols.map((c) => `"${c}"`).join(', ');
        const inserted = await sql(`INSERT INTO "${cfg.table}" (${colSql}) VALUES (${placeholders}) RETURNING id`, vals);
        await sql`INSERT INTO audit_log (user_id, action, table_name, record_id) VALUES (${user.id || null}, 'create', ${cfg.table}, ${inserted[0]?.id ?? null})`.catch(() => {});
        return json({ id: inserted[0]?.id }, 201);
      }

      if (request.method === 'DELETE' && idStr) {
        const id = Number(idStr);
        if (cfg.softDelete) {
          await sql(`UPDATE "${cfg.table}" SET is_active = false WHERE id = $1`, [id]);
        } else {
          await sql(`DELETE FROM "${cfg.table}" WHERE id = $1`, [id]);
        }
        await sql`INSERT INTO audit_log (user_id, action, table_name, record_id) VALUES (${user.id || null}, 'delete', ${cfg.table}, ${id})`.catch(() => {});
        return json({ ok: true });
      }
    }

    return json({ error: 'Not found' }, 404);
  },
};

export default worker;
