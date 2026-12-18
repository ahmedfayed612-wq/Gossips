/**
 * Creates one demo staff login per role (owner, manager, cashier, barista) for the demo.
 * Passwords are random and written ONLY to .demo-staff.local.json (git-ignored).
 * Usage: npm run db:demo-staff   (re-running skips accounts that already exist)
 */
import { config } from "dotenv";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

config({ path: ".env.local" });
neonConfig.webSocketConstructor = ws;

const ROLES = ["owner", "manager", "cashier", "barista"] as const;
const FILE = ".demo-staff.local.json";

async function main() {
  const base = process.env.NEON_AUTH_BASE_URL;
  const url = process.env.DATABASE_URL_OWNER;
  if (!base || !url) throw new Error("NEON_AUTH_BASE_URL and DATABASE_URL_OWNER are required");
  const saved: Record<string, { email: string; password: string }> = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
  const pool = new Pool({ connectionString: url });
  for (const role of ROLES) {
    const email = `demo-${role}@example.com`;
    const password = saved[role]?.password ?? randomBytes(12).toString("base64url");
    const existing = await pool.query(`select id from neon_auth."user" where email = $1`, [email]);
    if (!existing.rows.length) {
      const res = await fetch(`${base}/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ email, password, name: `Demo ${role}` }),
      });
      if (!res.ok) throw new Error(`sign-up failed for ${role}: ${res.status} ${await res.text()}`);
    }
    const { rows } = await pool.query(`select id from neon_auth."user" where email = $1`, [email]);
    await pool.query(
      `insert into staff_roles (user_id, email, display_name, role) values ($1, $2, $3, $4)
       on conflict (user_id) do update set role = excluded.role`,
      [rows[0].id, email, `Demo ${role}`, role],
    );
    saved[role] = { email, password };
  }
  await pool.end();
  writeFileSync(FILE, JSON.stringify(saved, null, 2) + "\n", { mode: 0o600 });
  console.log(`Demo staff ready for ${ROLES.join(", ")}. Credentials are in ${FILE} (git-ignored).`);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
