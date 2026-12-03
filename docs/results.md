# Cloudflare Free Tier Test Results & Migration Outline

## 1. Measured Metrics vs Cloudflare Free Limits

| Metric | Measured / Estimated | Cloudflare Free Limit | Status |
| --- | --- | --- | --- |
| **Static Export Files (`out/`)** | **84 files** (16 HTML pages + JS/CSS/JSON) | 20,000 files / site | **PASS** (0.4%) |
| **Static Redirects (`_redirects`)** | **< 100 rules** (current catalog) | 2,000 static + 100 dynamic | **PASS** (< 5%) |
| **Worker Requests / Day** | ~0/day for static assets & `_redirects` (`GO_REDIRECT_MODE=static`) | 100,000 requests/day | **PASS** |
| **PBKDF2 Login CPU (10,000 iters)** | Measured locally (`< 5 ms`) | 10 ms CPU / invocation | **PASS** (with Cloudflare Access JWT as zero-CPU fallback) |
| **Monthly Builds (5-min debounce)** | ~10–60 builds/month | 500 builds/month | **PASS** |

> **Note on Cold-Start / Live Workers.dev Latency:** Not measured against live Cloudflare edge yet because no Cloudflare account/API token is logged in from this machine; run `wrangler deploy` and `node ../scripts/compare.mjs` after creating your Cloudflare project.

## 2. GO / NO-GO Recommendation
- **GO on Cloudflare Free** when using `output: 'export'` + Workers Static Assets + `_redirects` (`GO_REDIRECT_MODE=static`) + Cloudflare Access JWT for admin.
- **Upgrade trigger ($5/month Workers Paid):** Upgrade immediately if link count exceeds `2,000` (requiring `/go/*` Worker DB lookups at high traffic) or if PBKDF2 / heavy API routes exceed `10 ms` CPU under load.

## 3. Production Migration Outline (Docs Only — Not Executed)
1. **Copy Vercel Blob → R2:** Script downloads existing `*.public.blob.vercel-storage.com` assets, generates `480w`/`960w`/`1600w` WebP variants, uploads to R2, and updates `product.image` / `vender.image` / `review.image` URLs in Neon.
2. **Switch Domain:** Set `PUBLIC_INDEXING=true`, attach `newcodedeals.com` to Cloudflare Workers/Pages, and keep the Vercel deployment intact as an instant DNS rollback.
3. **Gradual Rollout:** Migrate image assets and test brands one by one before flipping apex DNS.
