# CLAUDE.md — GO&SIPS ordering platform (built by WebState)

Read `AGENTS.md` too (Next.js 16 rules: this Next.js differs from older training data; check
`node_modules/next/dist/docs/` before using an API).

## What this is
A custom, single-business platform for Gossips (Obour City, Egypt): a bilingual (AR default, EN)
customer site that is also the menu + ordering channel (table QR, skip-the-line pickup, delivery),
and a staff dashboard (orders board, menu, seasons, tables/QR, staff, sales, settings, audit).
Master brief: `docs/PLAN.md`. Decisions: `docs/DECISIONS.md`. Placeholders: `docs/OPEN_ITEMS.md`.

## Stack
- Next.js 16 App Router, TypeScript strict, Tailwind v4 (tokens in `app/globals.css`).
- Neon: Lakebase Postgres (project `gossips`, id `autumn-paper-54473621`, aws-eu-central-1),
  Managed Better Auth (`@neon/auth`) for staff only. Branch `main` = demo/prod data, branch `test` = integration tests.
- Drizzle ORM + drizzle-kit migrations (`drizzle/`). Never edit the database by hand.
- zod for every input, env (`lib/env.ts`), API body and form.
- Vitest (unit + DB integration). Vercel hosting.

## Folder rules
```
app/[locale]/(site)/...           customer site (brand layer + ordering layer)
app/[locale]/(dashboard)/admin/   staff dashboard: (auth) sign-in/up, (app) gated pages
app/api/...                       route handlers (orders, admin, auth proxy, events, poll, og)
lib/db/        schema + app-role client (server-only)
lib/data/      read models (menu, board)          lib/orders/  engine, pricing, states, validation
lib/auth/      Neon Auth, permissions, guards      lib/admin/   server actions (mutations + audit)
lib/payments/  PaymentProvider interface           lib/realtime/ subscribe interface (poll today)
lib/client/    browser-only (cart store, utm/analytics beacon)
components/brand/  3D cup, seasons, frames (brand layer, lazy)    components/order/ menu, cart, checkout, status
components/ui/     tiny shared pieces (wordmark, mascot)          components/admin/ dashboard UI
```
- **Bundle rule (enforced by ESLint):** ordering pages, `components/order`, `components/ui`, `lib/**`
  and admin never import `components/brand`, `three` or `@react-three/*`.
- Components never query the DB. Pages call `lib/data/*` or `lib/orders/*`; mutations go through
  `lib/admin/actions.ts` or `app/api/*`, each calling `requirePermission()` on the server.

## Conventions
- Money: integer **piasters** (EGP × 100). Format only at the edge with `formatEGP`.
- Times: `timestamptz`, shown in `Africa/Cairo`. Business day (pickup codes) = Cairo date.
- Bilingual columns `*_ar` / `*_en`. UI strings live in `lib/i18n/en.ts` + `ar.ts` (same keys; a test checks).
- RTL: logical utilities only (`ps-/pe-/ms-/me-/start/end`). Wrap numbers/codes in `.num`, `dir="ltr"` for codes and phones.
- Names: files `PascalCase.tsx` for components, `kebab`/`camel` for lib; DB `snake_case`.

## Design tokens (sampled from their Instagram)
`--gs-blush #EAB3BB` (signature, sparingly) · `--gs-cream #EAD5D3` · `--gs-paper #F7F2EE` (background) ·
`--gs-sage #B0B49A` · `--gs-sand #DED0B1` · `--gs-taupe #988A77` (never text on light) ·
`--gs-ink #2B2522` (all text) · `--gs-ink-soft #5A504A` · `--gs-sage-deep #5C6148` (display headline only) ·
`--gs-raspberry #CD4A69` (handwritten Arabic accent only). Season accent via `--season-accent`.
Fonts: display `--font-display` (Unbounded stand-in; swap licensed face here), Instrument Serif (Latin labels),
Alexandria (all Arabic), Manrope (Latin UI). Motion: brand 600–900 ms eased; ordering < 200 ms, opacity/transform.
Contrast pairs are tested in `tests/unit/contrast.test.ts`.
Labels: `.micro` (tracked caps) only for poster corners, print and footer; `.label` (sentence case) everywhere else.
Items without photos are drawn by `components/order/DrinkCup.tsx`; add a recipe in `cup-recipes.ts` for new signatures.

## Human-review zones (flag "NEEDS HUMAN REVIEW" in reports)
- Access control: `lib/auth/*`, `lib/admin/actions.ts`, `app/api/admin/*`, `drizzle/0002_app_role_grants.sql`.
- Order state rules: `drizzle/0001_order_state_machine.sql` (DB trigger = source of truth), `lib/orders/states.ts`.
- Money math: `lib/orders/pricing.ts`, `lib/orders/engine.ts` (`placeOrder`, `markCashPaid`).
- Payments: `lib/payments/*` (Paymob not implemented yet; never store keys in DB, never log card data).

## Commands
```
npm run dev | build | typecheck | lint | test (unit) | test:db (Neon test branch)
npm run db:generate   # after editing lib/db/schema.ts
npm run db:migrate    # owner role; then db:app-role if the role password changed
npm run db:seed | db:demo-staff | photos:replace
```
Every ticket = one commit with tests. Never merge with failing tests. Placeholders use `TODO(gossips): ...`
and are listed in `docs/OPEN_ITEMS.md`.
