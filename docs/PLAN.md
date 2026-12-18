# PLAN — GO&SIPS ordering platform

Status (2026-12-18): first full build done as a private demo. The plan gate in the master prompt
(§18, "write the plan, then wait for OK") was skipped because the client asked to build, push and
deploy in one go. Everything below marked ✅ is built and tested; ⏳ is left for the next phase.

## 1. Architecture
```
Browser (customer, AR/EN)          Browser (staff)
   │  Next.js pages (server-rendered, force-dynamic)
   │  /api/orders, /api/orders/[token], /api/events, /api/poll/vote, /api/loyalty
   │                                   /api/admin/*, server actions (lib/admin/actions.ts)
   ▼                                   ▼
Next.js 16 on Vercel ── lib/orders/engine.ts (pricing, state, idempotency) ── Drizzle ── Neon Postgres (gossips_app role)
                     └─ lib/auth (Neon Auth = Managed Better Auth, staff only)        └─ triggers: order state machine + order_events log
```
- Customers never sign in. An order is identified by a 128-bit public token in the URL (`/order/<token>`).
- Staff sign in with Neon Auth; roles live in our `staff_roles` table (owner, manager, cashier, barista).
- The app connects as `gossips_app` (DML only). Migrations run as `neondb_owner` from a laptop/CI, never from Vercel.
- The order state machine lives in Postgres (`drizzle/0001_order_state_machine.sql`), so no code path can skip a state.
  `lib/orders/states.ts` mirrors it for UI buttons and is tested against it.

## 2. Data model (lib/db/schema.ts)
branches · staff_roles · tables · menu_categories · menu_items · modifier_groups · modifiers · item_modifier_groups ·
item_pairings · seasons (scene jsonb: lid charm, sleeve, liquid; accent; corner copy) · season_items · charm_stock ·
customers (phone, loyalty) · loyalty_ledger · delivery_zones · pickup_slots · promo_codes · orders · order_items ·
order_item_modifiers · order_events (append-only) · order_counters (pickup codes per Cairo day) · payments · refunds ·
polls · poll_options · poll_votes · analytics_events · audit_log (append-only) · rate_limits.
Money in piasters (integer). Times in timestamptz, shown in Africa/Cairo.

## 3. Order flow
placed (cash) or payment_pending (card, later) → accepted → preparing → ready → completed (pickup/dine-in)
or → out_for_delivery → delivered. Cancel from any open state (cashier+). Totals and identity columns are immutable
after insert. Each change writes an `order_events` row with actor + device from `set_config`.

Pricing happens only on the server (`lib/orders/pricing.ts`): the client sends item ids, modifier ids and quantities.
Idempotency key per checkout; 3 parallel submits produce one order (tested).

## 4. Phases and tickets
| Phase | Ticket | Status |
|---|---|---|
| 0 Setup | Next.js + Tailwind tokens, Neon project, Drizzle, env schema, CI | ✅ |
| 1 Data | schema, state-machine trigger, app role grants, seed (29 items, seasons, 10 tables, zones, poll) | ✅ |
| 2 Ordering | menu, item sheet with modifiers, cart with pairing nudge, checkout (pickup / table / delivery), status page with polling | ✅ |
| 2 Ordering | pickup time slots (Ramadan iftar pre-order), delivery map pin | ⏳ |
| 3 Brand | 3D cup hero (lazy, capability-gated, SVG fallback), four-corner frames, season showcase + landing pages, poll + story image, loyalty check | ✅ |
| 4 Dashboard | sign-in, roles, live board (accept/advance/cancel/paid, pause, pickup delay), menu manager (sold out, price, new item), tables + QR print (table cards, cup sticker, counter sign), staff roles, seasons (pin, charm stock), analytics, settings, audit log | ✅ |
| 4 Dashboard | photo upload to Neon Object Storage (today: photo URL field + `npm run photos:replace`), refunds/reconciliation UI | ⏳ |
| 5 Payments | Paymob card payments behind `PaymentProvider` (interface + disabled stub exist) | ⏳ needs keys + HUMAN REVIEW |
| 6 Hardening | unit + DB integration tests, security headers, rate limits, noindex | ✅ |
| 6 Hardening | Playwright e2e, Lighthouse on real devices, CSP nonces, Neon Realtime instead of polling | ⏳ |

## 5. Test results at handover
- `tsc --noEmit` clean, ESLint clean (with the bundle rule).
- Unit: 5 files, 31 tests pass. DB integration (Neon `test` branch): 11 tests pass.
- Manual run in the browser (375×812): Arabic home, English menu, item sheet, cart pairing, checkout, order G-101,
  barista sign-in → board only, accept → preparing → ready, order page shows the big pickup code. Barista calls to
  pause / cancel / mark paid return 403.
- JS gzipped first load: home 188 KB, menu 196 KB, checkout 180 KB. Next.js + React alone is ~177 KB
  (measured on the empty sign-in page), so the 150 KB target is not reachable on this stack. The 3D chunk (237 KB)
  loads only on the home/season pages after idle, never on ordering pages.
