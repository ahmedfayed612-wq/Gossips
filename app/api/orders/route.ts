import { NextResponse } from "next/server";
import { placeOrder } from "@/lib/orders/engine";
import { placeOrderSchema } from "@/lib/orders/validation";
import { rateLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/** Public: place an order. Rate-limited, validated with zod, priced on the server. */
export async function POST(req: Request) {
  if (!(await rateLimit("order", 10, 600))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const json = await req.json().catch(() => null);
  const parsed = placeOrderSchema.safeParse(json);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return NextResponse.json({ error: field === "phone" ? "phone" : "validation" }, { status: 400 });
  }
  try {
    const result = await placeOrder(parsed.data);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 409 });
    return NextResponse.json({ token: result.token, pickupCode: result.pickupCode, duplicate: result.duplicate }, { status: result.duplicate ? 200 : 201 });
  } catch (e) {
    console.error("order_failed", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
