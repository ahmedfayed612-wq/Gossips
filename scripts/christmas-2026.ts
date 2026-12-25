/**
 * Switches an existing database from the pumpkin season to Christmas 2026. Safe to run twice.
 * Run `npm run db:seed` first: it adds the season and the drink. This only touches rows the seed
 * leaves alone once they exist (the old season, the old photos, the category name).
 * Usage: npm run db:christmas            (dry run: prints what would change)
 *        npm run db:christmas -- --apply
 */
import { config } from "dotenv";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

config({ path: ".env.local" });
neonConfig.webSocketConstructor = ws;

const STEPS = [
  {
    what: "pumpkin season: unpin and end it on 30 November",
    sql: `update seasons set pinned = false, ends_at = '2026-11-30T23:59:00+02:00' where slug = 'pumpkin-season' and (pinned or ends_at > '2026-11-30T23:59:00+02:00') returning slug`,
  },
  {
    what: "retire the Halloween photos (pumpkins on the lids) and the season label",
    sql: `update menu_items set photo_url = null, is_seasonal = false where slug in ('pumpkin-pie-latte','cinnamon-latte','midnight-matcha') and (photo_url like '/demo/%' or is_seasonal) returning slug`,
  },
  {
    what: "put the Christmas drink first in its category",
    sql: `update menu_items set sort = -1 where slug = 'christmas-hot-chocolate' and sort <> -1 returning slug`,
  },
];

async function main() {
  const apply = process.argv.includes("--apply");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_OWNER });
  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const step of STEPS) {
      const { rows } = await client.query(step.sql);
      console.log(`${rows.length ? "change" : "ok    "}  ${step.what}${rows.length ? `: ${rows.map((r) => r.slug).join(", ")}` : ""}`);
    }
    await client.query(apply ? "commit" : "rollback");
    console.log(apply ? "Applied." : "Dry run, nothing saved. Add -- --apply to save.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
