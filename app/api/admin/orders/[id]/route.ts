import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { guard } from "@/lib/auth/api";
import { db, schema as s } from "@/lib/db";
import { markCashPaid, transitionOrder } from "@/lib/orders/engine";
import { boardNext } from "@/lib/orders/states";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("advance"), from: z.string() }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("paid") }),
]);

/** NEEDS HUMAN REVIEW: staff order actions. Role checked here; state rules enforced by the DB. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation" }, { status: 400 });
  const a = parsed.data;
  const permission = a.action === "advance" ? "order:advance" : a.action === "cancel" ? "order:cancel" : "order:mark_paid";
  const staff = await guard(permission);
  if (staff instanceof NextResponse) return staff;

  const [order] = await db.select().from(s.orders).where(eq(s.orders.id, id));
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const device = (req.headers.get("user-agent") ?? "").slice(0, 120);
  try {
    if (a.action === "advance") {
      // The client says which state it saw; a stale double-tap becomes a no-op instead of a skip.
      if (a.from !== order.status) return NextResponse.json({ ok: true, status: order.status, stale: true });
      const to = boardNext(order.status, order.channel);
      if (!to) return NextResponse.json({ error: "no_next" }, { status: 409 });
      const o = await transitionOrder(id, to, `${staff.role}:${staff.email}`, device);
      return NextResponse.json({ ok: true, status: o.status });
    }
    if (a.action === "cancel") {
      const o = await transitionOrder(id, "cancelled", `${staff.role}:${staff.email}`, device);
      return NextResponse.json({ ok: true, status: o.status });
    }
    const o = await markCashPaid(id, `${staff.role}:${staff.email}`);
    return NextResponse.json({ ok: !!o });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/illegal order transition/.test(msg)) return NextResponse.json({ error: "illegal_transition" }, { status: 409 });
    throw e;
  }
}
