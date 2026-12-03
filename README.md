# Cloudflare Test Suite (`/cloudflare`)

Separate Cloudflare-compatible front-end (`output: 'export'` + Workers Static Assets + `/go/*`) and admin (`Vite SPA` + `Worker API` + `R2` + `Neon HTTP`) targeting the `cf-test` Neon branch.

## Local Development (`wrangler dev`)
```bash
# 1. Front-end static build & local Worker preview
cd cloudflare/frontend
cp .env.example .env.local
cp .dev.vars.example .dev.vars
npm install && npm run build && npm run verify
npx wrangler dev

# 2. Admin SPA + Worker API
cd ../admin
cp .dev.vars.example .dev.vars
npm install && npm run build
npx wrangler dev
```

## Deploy to Cloudflare (`*.workers.dev`)
```bash
cd cloudflare/frontend && npx wrangler deploy
cd ../admin && npx wrangler deploy
```
Set secrets via `npx wrangler secret put DATABASE_URL` / `SESSION_SECRET` / `DATABASE_URL_READONLY`.
