# Decisions

Each entry: what, why, and what would change it.

**D-001 · In-house i18n instead of next-intl.** Two locales, one dictionary each (`lib/i18n`), a typed `t()`,
and the locale in the URL (`/ar`, `/en`). Keeps the client bundle small and works with Next 16's proxy without
a plugin. Revisit if we add a third language or need ICU plurals.

**D-002 · `cacheComponents` off, pages `force-dynamic`.** Menu, sold-out flags, queue time and seasons change
during the day from the dashboard; correctness beats caching for a single store. Revisit when traffic grows:
cache the catalog with tags and revalidate from the admin actions.

**D-003 · Display font stand-in (Unbounded).** Their wordmark face is unknown. Unbounded is free and close in feel.
One variable (`--font-display`) to swap when they send the licensed font.

**D-004 · Alexandria for all Arabic, Manrope for Latin UI, Instrument Serif for Latin labels.** Arabic serif
fallbacks looked wrong next to the brand, so Arabic "serif" labels use Alexandria Light.

**D-005 · `--gs-sage-deep #5C6148` for the big headline only.** The sampled sage fails contrast for text on paper;
this darker sage passes AA large text. Body text is always `--gs-ink`.

**D-006 · Polling for live status (ETag + 304), not websockets.** Works on Vercel with no extra service. Board and order page
poll every 3 s, paused when the tab is hidden, with backoff. `lib/realtime` is an interface so Neon
Realtime can replace it (`REALTIME_MODE`).

**D-007 · Rate limiting in Postgres (`rate_limits` table), not Upstash.** One less service and account for the demo.
Fixed window per IP hash. Move to Upstash Redis if order volume makes this table hot.

**D-008 · Staff sign up themselves, the owner grants the role.** A new account has no access until an owner gives
it a role in Staff. The owner cannot change their own role. No invite emails needed.

**D-009 · Photo URL field instead of uploads (for now).** Neon Object Storage needs a bucket and upload flow; the
demo uses cropped photos from their Instagram (no faces) in `public/demo`. `npm run photos:replace` maps real photos
by slug when they arrive.

**D-010 · Demo banner and noindex everywhere.** `DEMO_MODE=true` shows a banner; robots.txt disallows all;
`X-Robots-Tag: noindex` header on every response. This is a private demo until Gossips signs off.

**D-011 · Paymob deferred.** Cash at the counter / on delivery only. The `PaymentProvider` interface, the
`payment_pending` state and the `payments`/`refunds` tables exist so card payments drop in without schema changes.
Keys go in server env only, never in the DB; card data is never stored or logged.

**D-012 · Bundle size target not met (honest finding).** Framework baseline is ~177 KB gz. Ordering pages are
180–196 KB. Work done: zod kept off the client, 3D isolated by lint rule and lazy import. Further cuts would need
dropping React Server Components features we use, not worth it for this store.

**D-013 · Order state machine in a database trigger.** Code bugs or a future admin tool cannot put an order into an
illegal state or edit totals after placing. The trade-off is that changes to states need a migration.

**D-014 · Two database roles.** `gossips_app` has DML only, cannot read Neon Auth secrets, and cannot update or
delete history tables. The owner role stays off Vercel.

**D-015 · Drawn items instead of grey placeholders.** Until real photos arrive, every item without a photo is drawn
(`components/order/DrinkCup.tsx`, recipes in `cup-recipes.ts`): the Gossips clear cup with the drink's own layers
(cold foam, body, base syrup, printed logo and raspberry line, as in brand reference 04), a juice cup with a straw,
a branded hot cup, or a pastry on a plate. New items from the dashboard get a drawing from their name. A real photo
always wins.

**D-016 · One motion moment, no scroll reveals.** The hero cup settles in once on first paint, the drawn cup stays
until the 3D cup has drawn its first frames, then they crossfade. Section-by-section fade-ins were removed: they left
content half-visible while scrolling and read as template motion.

**D-017 · All-caps micro-copy only where their posters use it.** The tracked uppercase style (`.micro`) is kept for
the four-corner poster frames, printed QR cards and the footer line. Everything else uses sentence-case `.label`.
Buttons put the action first and the price on the far side ("Add to order … EGP 110") instead of joining them with dots.

**D-018 · Server functions run in Frankfurt (`fra1`).** Set in `vercel.json`. The Neon database is in
aws-eu-central-1 (Frankfurt); Vercel's default (Washington, `iad1`) put an ocean between every query and the
database. Frankfurt is also the closest Vercel region to Egypt. If the database ever moves, move this with it.

**D-019 · The whole site is built from the Christmas cup (2026-12-25).** Replaces D-003, D-004, D-005, D-015 and the
label part of D-017. Colors are sampled from the sleeve, motifs and the wordmark are read from its print, and the hero
unrolls the sleeve across the page in step with the live 3D cup. Rubik replaces four font families.

**D-020 · No drawn products and no drawn mascot.** The stand-in cups, pastries and bird are gone. Items without a photo
are text, like a menu board. The deer from the sleeve took over the order-progress job.

**D-021 · The 3D cup.** The client's file (6.3 MB) is compressed to 1.5 MB with meshopt and WebP. It loads after the page is
idle, never on 2G or with data saver, and a still photo of the same cup is on screen from the first paint. The decoder is
WebAssembly, so the CSP allows `'wasm-unsafe-eval'` (compiling WASM only, not running strings as code) and `blob:` fetches
for the textures inside the file. React Three Fiber was dropped: one object does not need it.

**D-022 · AR.** iPhone and iPad open the client's `.usdz`; Android opens `gossips-cup-ar.glb` (plain textures, no
compression extensions, because Scene Viewer does not read them). Both are life size: 9 cm across.

**D-023 · Seasons end by date.** Christmas runs 1 December to 10 January, past Coptic Christmas. Olive and yarn stay as
the winter look afterwards; the season name, drink and featured item change with the season row.

**D-024 · Bundle target met.** With one font family, no React Three Fiber and no drawn artwork, the menu page loads 150 KB of
compressed JavaScript (was 195 KB; the brief's target was 150 KB). The 3D code (about 160 KB) and the cup load on the home page only.

**D-025 · Stock photos as stand-ins (2026-12-25).** The client has no product photos yet and asked for internet ones. All come from
Unsplash under its free commercial license, cropped to 5:4 with one shared warm grade, and are credited in docs/PHOTO_CREDITS.md. The
menu became photo cards and carries a line saying photos are for illustration. Photos found to show a different filling (salmon, egg) were rejected; the loose matches are listed with the credits.
