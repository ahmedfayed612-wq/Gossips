import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { headers } from "next/headers";

/**
 * Fixed-window rate limiter stored in Postgres (rate_limits table).
 * Neon has no KV store; an Upstash Redis adapter can replace this behind the same
 * function when traffic needs it (see docs/DECISIONS.md).
 */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number, subject?: string): Promise<boolean> {
  const who = subject ?? (await clientIp());
  const key = `${bucket}:${createHash("sha256").update(who).digest("hex").slice(0, 32)}`;
  const rows = await db.execute<{ count: number }>(sql`
    insert into rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning count`);
  const count = Number(rows.rows[0]?.count ?? 0);
  return count <= limit;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
