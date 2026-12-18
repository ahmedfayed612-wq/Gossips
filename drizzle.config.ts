import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  // Migrations always run as the owner role, never the app role.
  dbCredentials: { url: process.env.DATABASE_URL_OWNER ?? "" },
});
