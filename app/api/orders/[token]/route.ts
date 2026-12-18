import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getPublicOrder } from "@/lib/orders/engine";

export const dynamic = "force-dynamic";

/** Public: one order's status by its unguessable token. Polled by the status page. */
export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getPublicOrder(token);
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const body = JSON.stringify(order);
  const etag = `"${createHash("sha1").update(body).digest("base64url")}"`;
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: { etag } });
  return new NextResponse(body, { headers: { "content-type": "application/json", etag, "cache-control": "no-store" } });
}
