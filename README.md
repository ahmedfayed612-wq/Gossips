# GO&SIPS — ordering platform

Bilingual (Arabic / English) website, menu and ordering channel for **Gossips**, Obour City,
plus the staff dashboard that runs it. Built by WebState. **Private demo**: every page is `noindex`.

- Customer site: `/ar` (default) or `/en` — home, `/menu`, `/t/<table-token>` (table QR), `/checkout`,
  `/order/<token>` (live status), `/season/<slug>` (Instagram landing page).
- Staff dashboard: `/ar/admin` — orders board, menu, seasons, tables & QR, staff, sales, settings, audit log.

## Run locally
Requirements: Node 20.9+ (24 recommended), access to the Neon project `gossips`.

```bash
npm install
cp .env.example .env.local      # fill in values (see comments in the file)
npm run db:migrate              # owner role: schema, state-machine trigger, app role grants
npm run db:app-role             # lets gossips_app log in with APP_DB_PASSWORD
npm run db:seed                 # menu, seasons, 10 tables, delivery zones, poll
npm run db:demo-staff           # optional: one demo login per role -> .demo-staff.local.json
npm run dev
```

## Tests
```bash
npm run typecheck && npm run lint
npm test            # unit: pricing, state machine mirror, permissions, phone, quote, i18n keys, WCAG contrast
npm run test:db     # integration on the Neon "test" branch (.env.test.local): DB roles, trigger, idempotency, tokens
```

## Deploy (Vercel)
Live demo: https://gossips-seven.vercel.app (Vercel project `gossips`, team ahmedfayed612-wq's projects).
Code: https://github.com/ahmedfayed612-wq/Gossips. Every push to `main` deploys to production; other branches get preview
deployments. Manual deploy from this folder: `npx vercel deploy --prod` (`.vercelignore` keeps secrets out). Environment variables on Vercel (Production + Preview):
`DATABASE_URL` (app role, pooled), `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `NEXT_PUBLIC_SITE_URL`,
`DEMO_MODE`, `REALTIME_MODE`. The owner connection string is **never** set on Vercel.
After a new domain: add it to Neon Auth trusted domains (see `docs/RUNBOOKS.md`).

## Docs
- `CLAUDE.md` — stack, folder rules, tokens, human-review zones (read first)
- `docs/PLAN.md` — architecture, data model, phases and what is built
- `docs/DECISIONS.md` — decisions and why · `docs/OPEN_ITEMS.md` — every placeholder to replace
- `docs/RUNBOOKS.md` — restore a backup, rotate keys, add staff, new season, replace photos
- `docs/BRAND.md` — the brand system read from their Instagram · `docs/brand-reference/` — the 8 screenshots
