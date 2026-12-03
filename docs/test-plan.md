# Manual QA Test Plan (`/cloudflare`)

1. **Auth & Security:**
   - Sign in at `/login` on `newcodedeals-cf-admin-test.workers.dev` (verify `httpOnly; Secure; SameSite=Strict` cookie).
   - Verify 5 failed logins trigger `429` rate limit via `login_attempts`.
2. **Entity CRUD:**
   - Create, edit, and soft-delete (`is_active = false`) one item in Categories, Vendors, Products, Coupons, Reviews, Google Tags, Currencies, and Users.
   - Verify `audit_log` records every write.
3. **Media Upload (R2):**
   - Upload a PNG/JPEG/WebP image in Dashboard; verify browser `<canvas>` generates `original`, `480w`, `960w`, `1600w` WebP variants and R2 returns public URLs.
4. **Publish & Rebuild:**
   - Click **Publish & Rebuild**; verify first call returns `queued` and a second call within 5 minutes returns `debounced`.
5. **Public Test Site (`*.workers.dev`):**
   - Verify `X-Robots-Tag: noindex, nofollow`, `<meta name="robots" content="noindex,nofollow">`, and `robots.txt` `Disallow: /`.
   - Verify `/go/product/<id>` returns `302` preserving `?ref=` and stripping `utm_source=chatgpt.com`.
   - Verify Copy Code modal, GTM `click_get_deal` / `click_get_code` events, 360px mobile layout, and Lighthouse mobile scores.
