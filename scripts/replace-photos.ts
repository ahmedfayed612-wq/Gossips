/**
 * Swap the private demo imagery (cropped Instagram screenshots in public/demo/) for official
 * photos. Put files in public/menu/<item-slug>.webp (or .jpg/.png), then run:
 *   npm run photos:replace            # dry run, lists what would change
 *   npm run photos:replace -- --apply # writes photo_url for each matching item (owner role)
 * TODO(gossips): upload to Neon Object Storage instead once the media bucket is enabled.
 */
import { config } from "dotenv";
import { existsSync, readdirSync } from "node:fs";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

config({ path: ".env.local" });
neonConfig.webSocketConstructor = ws;

async function main() {
  const apply = process.argv.includes("--apply");
  const dir = "public/menu";
  if (!existsSync(dir)) throw new Error(`Create ${dir}/ with files named after item slugs first.`);
  const files = readdirSync(dir).filter((f) => /\.(webp|jpe?g|png|avif)$/i.test(f));
  const pool = new Pool({ connectionString: process.env.DATABASE_URL_OWNER });
  for (const f of files) {
    const slug = f.replace(/\.[^.]+$/, "");
    const { rows } = await pool.query(`select id, photo_url from menu_items where slug = $1`, [slug]);
    if (!rows.length) {
      console.log(`skip ${f}: no item with slug "${slug}"`);
      continue;
    }
    console.log(`${apply ? "set" : "would set"} ${slug}: ${rows[0].photo_url ?? "(none)"} -> /menu/${f}`);
    if (apply) await pool.query(`update menu_items set photo_url = $1 where id = $2`, [`/menu/${f}`, rows[0].id]);
  }
  await pool.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
