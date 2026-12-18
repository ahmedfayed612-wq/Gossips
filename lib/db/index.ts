import "server-only";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import { env } from "@/lib/env";
import * as schema from "./schema";

// Node runtimes before 22 have no global WebSocket.
if (typeof WebSocket === "undefined") neonConfig.webSocketConstructor = ws;

declare global {
  var __gossipsPool: Pool | undefined;
}

/**
 * App-role connection (pooled DATABASE_URL). This is the only database handle the
 * running app uses. Components never import this: they call the data-access layer
 * in lib/data/* and lib/orders/*.
 */
const pool = globalThis.__gossipsPool ?? new Pool({ connectionString: env().DATABASE_URL, max: 5 });
if (process.env.NODE_ENV !== "production") globalThis.__gossipsPool = pool;

export const db = drizzle({ client: pool, schema });
export type DB = typeof db;
export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export { schema };
