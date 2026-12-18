/**
 * Lets the app role log in with APP_DB_PASSWORD (kept only in env, never in git).
 * Run after migrations, and again to rotate the password (see docs/RUNBOOKS.md).
 */
import { config } from "dotenv";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

config({ path: ".env.local" });
neonConfig.webSocketConstructor = ws;

async function main() {
  const url = process.env.DATABASE_URL_OWNER;
  const pw = process.env.APP_DB_PASSWORD;
  if (!url || !pw) throw new Error("DATABASE_URL_OWNER and APP_DB_PASSWORD are required");
  if (!/^[A-Za-z0-9]{24,}$/.test(pw)) throw new Error("APP_DB_PASSWORD must be 24+ alphanumeric characters");
  const pool = new Pool({ connectionString: url });
  await pool.query(`ALTER ROLE gossips_app WITH LOGIN PASSWORD '${pw}'`);
  await pool.end();
  console.log("gossips_app can log in.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
