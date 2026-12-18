import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { guard } from "@/lib/auth/api";
import { db, schema as s } from "@/lib/db";
import { getDefaultBranch } from "@/lib/data/menu";

/** Rush control: pause pickup ordering for 10/20/30 minutes, or resume (0). */
export async function POST(req: Request) {
  const staff = await guard("pickup:pause");
  if (staff instanceof NextResponse) return staff;
  const parsed = z.object({ minutes: z.union([z.literal(0), z.literal(10), z.literal(20), z.literal(30)]) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation" }, { status: 400 });
  const branch = await getDefaultBranch();
  const until = parsed.data.minutes ? new Date(Date.now() + parsed.data.minutes * 60_000) : null;
  await db.update(s.branches).set({ pickupPausedUntil: until }).where(eq(s.branches.id, branch.id));
  await audit(staff, "pickup.pause", "branch", branch.id, { pickupPausedUntil: branch.pickupPausedUntil }, { pickupPausedUntil: until });
  return NextResponse.json({ ok: true, until: until?.toISOString() ?? null });
}
