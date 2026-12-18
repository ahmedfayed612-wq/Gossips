import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { normalizeEgyptPhone } from "@/lib/orders/validation";
import { rateLimit } from "@/lib/ratelimit";

/**
 * Public stamp lookup by phone. Rate-limited and returns ONLY the stamp count,
 * never order history, until OTP verification exists.
 */
export async function POST(req: Request) {
  if (!(await rateLimit("loyalty", 5, 600))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const parsed = z.object({ phone: z.string().max(30) }).safeParse(await req.json().catch(() => null));
  const phone = parsed.success ? normalizeEgyptPhone(parsed.data.phone) : null;
  if (!phone) return NextResponse.json({ error: "phone" }, { status: 400 });
  const [row] = await db
    .select({ n: sql<number>`coalesce(sum(${s.loyaltyLedger.delta}), 0)::int` })
    .from(s.customers)
    .leftJoin(s.loyaltyLedger, eq(s.loyaltyLedger.customerId, s.customers.id))
    .where(eq(s.customers.phone, phone));
  return NextResponse.json({ stamps: row?.n ?? 0 });
}
