# Phase 0 — Cloudflare Compatibility & Architecture Report

## 1. Existing System Inventory

### Public Front-End (`newcodedeals.com`, Next.js 14 App Router on Vercel)
- **Routes**: `/`, `/categories`, `/categories/[slug]`, `/products`, `/product/[slug]`, `/stores`, `/store/[slug]`, `/coupon/[slug]`, `/blog`, `/review/[slug]`, `/search`, `/about`, `/contact`, `/privacy`, `/terms`, `/sitemap.xml`, `/robots.txt`, `/go/[type]/[id]`, `/api/revalidate`.
- **Features**: Multi-brand hero + Featured Brands strip, Top Coupons Today with category tabs + masked code/copy/modal, Hot Deals with 2-per-brand diversity rule, Category Showcase rows, Popular Stores, Buying Guides, Category Explorer with Quick Finder / dynamic spec filters / sortable Comparison Table, Product detail with verified specs & sticky mobile CTA, Store detail, Search, GTM `dataLayer` tracking (`click_get_deal`, `click_get_code`, `copy_code`, `select_category_tab`, `search`, `view_item_list`).

### Admin App (`affiliate-admin`, Vite + React + Vercel Serverless)
- **UI**: Dashboard, Categories, Vendors, Products, Coupons, Reviews, Google Tags, Users, Currency (`dm_tiente`), Rich Text (`react-quill`), Image upload.
- **API (`/api/*`)**: `auth/login`, `auth/logout`, `auth/me`, `admin/dashboard`, `admin/data-health`, `admin/audit-log`, `admin/upload`, `admin/[entity]`, `admin/[entity]/[id]`, `admin/preview-token`.

---

## 2. Vercel / Node Dependency Mapping to Cloudflare Free

| Dependency / Feature | Current (Vercel / Node) | Cloudflare Free Mapping | Action | Risk |
| --- | --- | --- | --- | --- |
| **ISR / `revalidate` / `POST /api/revalidate`** | Next.js `unstable_cache` + `revalidateTag` | Static export (`output: 'export'`) rebuilt via debounced Deploy Hook / GitHub Actions `workflow_dispatch` | **Replace** | Low — edits go live after build (~1–2 min) instead of instant ISR; 500 builds/month cap mitigated by 5-min debounce |
| **`next/image` optimizer (`/_next/image`)** | Vercel Image Optimization server | `images: { unoptimized: true }` + client-side canvas WebP variants (`original`, `480w`, `960w`, `1600w`) uploaded to R2 + `srcset`/`sizes` | **Replace** | Low — zero server CPU; existing Vercel Blob URLs fall back cleanly to original URL |
| **Outbound `/go/[type]/[id]`** | Next.js Route Handler (`302`, `noindex`) | Dual switchable implementation: **(a)** Worker reading Neon HTTP + Cache API (60s TTL), **(b)** static `_redirects` (up to 2,000 rules) | **Replace** | Low — static `_redirects` uses 0 Worker requests; Worker mode supports instant DB updates |
| **`pg` TCP Pool** | `pg.Pool` over TCP | `@neondatabase/serverless` `neon()` HTTP driver (build-time & Worker runtime) | **Replace** | Low — HTTP driver works natively in Workers without TCP sockets |
| **`@vercel/blob`** | Vercel Blob REST upload | Cloudflare **R2** bucket binding (`env.MEDIA_BUCKET`) | **Replace** | Low — zero egress fees, no token in code |
| **`@vercel/node` handlers** | Node serverless functions | Cloudflare Workers `fetch(request, env, ctx)` router with `nodejs_compat` | **Replace** | Low |
| **`bcryptjs`** | Slow JS bcrypt (exceeds 10 ms CPU on Workers Free) | **WebCrypto PBKDF2-SHA256** (tuned to `< 5 ms` CPU) + legacy SHA-256 upgrade-on-login + **Cloudflare Access JWT** (`Cf-Access-Jwt-Assertion`) fallback | **Replace** | Medium — PBKDF2 iterations must be benchmarked under 10 ms CPU; Access JWT removes password CPU entirely |
| **`jose` (JWT)** | Node/Edge JWT | `jose` WebCrypto (`SignJWT` / `jwtVerify`) in Workers | **Keep** | Low |
| **`sanitize-html` / `zod`** | Server-side validation & HTML sanitization | `zod` + lightweight regex/allowlist HTML sanitizer (no heavy DOM parser) | **Keep / Adapt** | Low |
| **Client-side `/search`** | Server-rendered dynamic route | Build-time generated `/search-index.json` + client-side instant filtering | **Replace** | Low — 0 Worker requests |

---

## 3. Introspected Neon Schema (`cf-test` target)
Introspected from `information_schema.columns` (`public` schema):
- `categorys`: `id`, `name`, `slug`, `description`, `affiliate_link`, `tags`, `image` (ARRAY), `parent_category_id`, `is_featured`, `is_active`, `spec_definitions` (jsonb), `homepage_priority`, `hero_title`, `hero_subtitle`, `seo_title`, `seo_description`, `faq` (jsonb), `noindex`, `created_at`, `updated_at`.
- `vender`: `id`, `name`, `slug`, `tags`, `website_link`, `is_featured`, `is_active`, `image` (ARRAY), `category_id`.
- `product`: `id`, `name`, `slug`, `affiliate_link`, `tags`, `description`, `image` (ARRAY), `price`, `discounted_price`, `discount_percentage`, `is_featured`, `is_active`, `category_id`, `vender_id`, `homView`, `numStart`, `currency`, `specs` (jsonb), `original_price`, `source_url`, `external_id`, `verified_at`, `seo_title`, `seo_description`, `sort_order`, `noindex`, `created_at`, `updated_at`.
- `coupon`: `id`, `code`, `tags`, `discount`, `expires_at`, `description`, `affiliate_link`, `is_featured`, `is_active`, `category_id`, `name`, `slug`, `currency`, `vender_id`, `usage_type`, `discount_type`, `short_description`, `terms`, `verified_at`, `is_exclusive`, `created_at`, `updated_at`.
- `coupon_products`: `coupon_id`, `product_id`.
- `review`: `id`, `title`, `tags`, `content`, `affiliate_link`, `user_id`, `is_featured`, `is_active`, `product_id`, `slug`, `author`, `image` (ARRAY), `excerpt`, `published_at`, `seo_title`, `seo_description`, `noindex`, `created_at`, `updated_at`.
- `google_tags`: `id`, `link_path`, `google_ads_id`, `created_at`, `updated_at`.
- `dm_tiente`: `id`, `ma_tiente`, `ten_tiente`, `ky_hieu`, `ty_gia_tham_chieu`, `dang_kich_hoat`.
- `user`: `id`, `username`, `email`, `password_hash`, `first_name`, `last_name`, `is_active`, `role`, `created_at`.
- `audit_log`: `id`, `user_id`, `action`, `table_name`, `record_id`, `diff` (jsonb), `created_at`.
- `login_attempts`: `id`, `ip_address`, `username`, `failed_count`, `first_failed_at`, `locked_until`.

Additive migration `001_cf_test_additions.sql` will ensure `rebuild_jobs` (for debounced publish tracking & monthly build count) and any missing columns exist idempotently on `cf-test`.

---

## 4. Minimal Architecture Decision
- **Front-End (`/cloudflare/frontend`)**: Next.js 14 with `output: 'export'` + `images: { unoptimized: true }` hosted on **Cloudflare Workers Static Assets** (`wrangler.jsonc`). Build-time data fetched from Neon `cf-test` via `@neondatabase/serverless` (read-only role).
- **Redirects (`/go/*`)**: Switchable via `GO_REDIRECT_MODE`:
  - `static` (`_redirects` generated at build time — **recommended** while total links `< 2,000`, uses 0 Worker requests & 0 ms CPU).
  - `worker` (Worker route `/go/:type/:id` querying Neon HTTP with Cache API `60s` TTL — used when link count exceeds 2,000 or instant link updates are required).
- **Admin (`/cloudflare/admin`)**: Vite + React SPA served as static assets + same-origin Worker API (`/api/*`) with `nodejs_compat`, Neon HTTP driver, R2 binding (`MEDIA_BUCKET`), WebCrypto PBKDF2 / Cloudflare Access JWT auth, and debounced publish trigger.
