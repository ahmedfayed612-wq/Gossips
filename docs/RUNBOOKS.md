# Runbooks

Neon project `gossips` (`autumn-paper-54473621`, aws-eu-central-1). Branches: `main` (live data), `test` (integration tests).

## Restore data after a mistake
1. Neon Console → project gossips → Branches → `main` → **Restore**. Pick a time before the mistake
   (inside the project's history window). Neon keeps the pre-restore state as a backup branch.
2. Safer option: create a branch from that past time, check the data there, then copy the rows you need back.
3. After a restore, re-run `npm run db:app-role` only if roles changed (they normally do not).

## Rotate the app database password
1. Put a new random value in `APP_DB_PASSWORD` in `.env.local` (e.g. `openssl rand -hex 24`).
2. `npm run db:app-role` (runs `ALTER ROLE gossips_app ... PASSWORD`).
3. Update `DATABASE_URL` locally and on Vercel (Settings → Environment Variables), then redeploy.
   Old connections fail until the redeploy finishes, so do this outside opening hours.

## Rotate the auth cookie secret
1. New value: `openssl rand -base64 32`.
2. Set `NEON_AUTH_COOKIE_SECRET` on Vercel and redeploy. All staff are signed out and sign in again.

## Add a staff member
1. They open `/ar/admin/sign-up` and create an account (email + password).
2. They see "no access yet". The owner opens **Staff**, finds them, and picks a role
   (barista: board only; cashier: + cancel and mark paid; manager: + menu, seasons, tables, settings, sales; owner: everything).
3. To remove access: Staff → Revoke. Every change is in the Audit log.

## Add a domain (custom domain or new Vercel URL)
Sign-in fails with "Invalid origin" until the domain is trusted:
Neon Console → project gossips → Auth → Trusted domains → add `https://<domain>`.
Then set `NEXT_PUBLIC_SITE_URL` on Vercel to the new domain (QR codes use it) and redeploy. Reprint QR cards.

## Start a new season
Dashboard → Seasons: set dates, accent colour, corner copy, scene (lid charm, sleeve, liquid), add drinks,
set charm stock, pin it. Share `/<locale>/season/<slug>` in the Instagram bio. Unpin the old season.

## Replace product photos
Put files in `public/menu/<item-slug>.webp` (or .jpg/.png), run `npm run photos:replace` (dry run),
then `npm run photos:replace -- --apply`. Commit the images and push.

## A table QR code was shared publicly
Dashboard → Tables → Rotate token on that table, then print its card again. The old link stops working.

## Pause pickup orders during a rush
Dashboard → Board → pause pickup for 10, 20 or 30 minutes (0 resumes). New pickup orders are refused until then;
table and delivery orders still come in. For a single item, mark it Sold out in Menu.

## Switch an existing database to Christmas 2026
`npm run db:seed`, then `npm run db:christmas` (prints what would change) and `npm run db:christmas -- --apply`.
