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
components/brand/  3D cup, loyalty, poll, footer (brand layer, lazy)    components/order/ menu, cart, checkout, status
components/ui/     tiny shared pieces (wordmark, stitches, header)          components/admin/ dashboard UI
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

## Design system: the Christmas cup
Everything visual comes from the printed sleeve of the client's cup (`public/cup/`). Read `docs/BRAND.md` before restyling.
- Tokens in `app/globals.css`: `olive` (brand pages), `olive-deep` (rail, footer), `thread` (text on olive), `deer` (accent, large only on
  olive), `rust` / `rust-deep` (late, errors, Sips card), `paper` / `paper-deep` (menu, forms, dashboard), `ink` / `ink-soft` (text on paper).
  Every text pair is checked in `tests/unit/contrast.test.ts`: add new pairs there.
- Type: Rubik for both scripts. Loud lettering is stitched with `components/ui/Stitch.tsx`, never set in a second font.
  Latin capitals and digits can be sewn freely. Arabic is joined, so each phrase is stored whole in `lib/brand/stitch-font.ts`;
  unknown Arabic falls back to bold type. Change the Arabic headline and a test tells you to regenerate it.
- Knit bands: `.knit` + `.knit-deer | .knit-snow | .knit-edge`. They are the real print; do not redraw or recolor them.
- Classes: `.title`, `.label`, `.btn` (`-thread` on olive, `-olive` on paper, `-line`, `-sm`), `.field`, `.link`.
- The one motion moment is the headline being sewn and the cup's single turn on arrival. No scroll reveals, no scroll takeover.
- No drawn products. An item without a photo gets the stitched snowflake tile. New photos: 5:4, warm, dark background; credit stock in
  `docs/PHOTO_CREDITS.md` and never show a filling or ingredient the item does not have.
- 3D: `components/brand/cup-scene.ts` must match `public/cup/hero.webp` (camera, light, angle); re-shoot the still if you change it.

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
