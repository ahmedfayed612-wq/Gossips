# Open items — what Gossips needs to send or confirm

Everything here is a placeholder in the demo, marked `TODO(gossips)` in code.
Nothing on this list was invented as fact; it is shown as demo data until confirmed.

## Christmas
- [ ] **Christmas Hot Chocolate**: confirm the name and the price (EGP 120 is a placeholder).
- [ ] The Arabic name printed on the cup is missing letters (see docs/BRAND.md). Check before printing more sleeves.
- [ ] Try AR on a real iPhone and a real Android phone.

## Menu and prices (scripts/seed-data.ts)
- [ ] **Every price is a placeholder** (29 items, all modifiers). Real price list needed.
- [ ] Hot coffee: only Espresso and Americano were readable on the menu board. Full hot menu needed.
- [ ] Item descriptions (EN and AR) are drafts written for the demo.
- [ ] Modifier prices (size, milk, extra shot, syrups) are placeholders.
- [ ] Which items pair with which (the cart "goes well with" prompt) — current pairings are guesses.

## Copy
- [ ] **All Arabic copy is a draft** in Egyptian colloquial (`lib/i18n/ar.ts`, seed names and descriptions). Needs review by Ahmed / Gossips.
- [ ] Ramadan campaign name, corner copy (one line is literally `TODO(gossips)`), and drinks.

## Store details (scripts/seed.ts)
- [ ] Exact mall name, full address, where in the mall.
- [ ] Opening hours (and Ramadan hours).
- [ ] WhatsApp number for the order-status "message us" link.
- [ ] Delivery: real areas, fees, minimum order, whether they deliver at all.
- [ ] Loyalty rule (demo: 1 stamp per drink, 6 stamps = 1 free drink).
- [ ] Promo codes (demo: SIPSLOW, GOSSIPS10).

## Brand assets
- [ ] Official wordmark vector. The site now uses the real lettering, traced from the cup; the original file would be crisper at very large sizes.
- [ ] Official mascot vector (the drawn stand-in was removed; the sleeve's deer is used instead).
- [ ] **Product photography for every item.** 28 of 30 items use free stock photos as stand-ins (docs/PHOTO_CREDITS.md). The menu says photos are for illustration. Replace them before launch, starting with the ones listed as not an exact match.

## Seasons
- [x] Pumpkin season ended, Christmas is live (2026-12-25).
- [ ] Ramadan dates (seeded as 2027-02-08 → 2027-03-09, expected; confirm).

## Engineering (WebState)
- [ ] Paymob: account, integration ids, HMAC secret → implement `lib/payments` (NEEDS HUMAN REVIEW).
- [ ] Pickup time slots UI (table exists) for iftar/suhoor pre-orders.
- [ ] Neon Object Storage bucket + upload in the menu manager.
- [ ] Refunds / end-of-day reconciliation screen.
- [ ] CSP nonces (today `script-src 'unsafe-inline'` because Next injects inline scripts).
- [ ] Playwright e2e and Lighthouse runs on a real mid-range Android phone.
- [ ] Neon Realtime transport instead of polling.
- [ ] Custom domain, then add it to Neon Auth trusted domains.
- [x] Demo staff accounts removed (2026-12-18); ahmedfayed612@gmail.com is the owner.
- [ ] Remove the demo orders (G-101 local test, G-102 deploy check) before going live.
