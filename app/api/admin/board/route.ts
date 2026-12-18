import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { guard } from "@/lib/auth/api";
import { getBoard } from "@/lib/data/board";
import { getQueueState } from "@/lib/data/menu";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const staff = await guard("board:view");
  if (staff instanceof NextResponse) return staff;
  const queue = await getQueueState();
  const body = JSON.stringify({
    orders: await getBoard(queue.branch.id),
    pickupPausedUntil: queue.pickupPaused ? queue.branch.pickupPausedUntil?.toISOString() : null,
    lateThresholdMinutes: queue.branch.lateThresholdMinutes,
    readyInMinutes: queue.readyInMinutes,
  });
  const etag = `"${createHash("sha1").update(body).digest("base64url")}"`;
  if (req.headers.get("if-none-match") === etag) return new NextResponse(null, { status: 304, headers: { etag } });
  return new NextResponse(body, { headers: { "content-type": "application/json", etag, "cache-control": "no-store" } });
}
