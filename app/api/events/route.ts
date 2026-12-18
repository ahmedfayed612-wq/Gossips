import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

const utm = z.string().max(100).nullish();
const body = z.object({
  name: z.enum(["page_view", "menu_view", "add_to_cart", "checkout_start", "payment_failed", "qr_scan", "pairing_shown", "pairing_accepted"]),
  path: z.string().max(200).default(""),
  sessionId: z.string().max(64).default(""),
  utm: z.object({ source: utm, medium: utm, campaign: utm, content: utm }).nullish(),
  props: z.record(z.string(), z.union([z.string().max(100), z.number(), z.boolean()])).default({}),
});

/** Public analytics beacon. Fire-and-forget; never blocks ordering. */
export async function POST(req: Request) {
  if (!(await rateLimit("events", 120, 60))) return new NextResponse(null, { status: 204 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 204 });
  const e = parsed.data;
  await db.insert(s.analyticsEvents).values({
    name: e.name,
    path: e.path,
    sessionId: e.sessionId,
    utmSource: e.utm?.source ?? null,
    utmMedium: e.utm?.medium ?? null,
    utmCampaign: e.utm?.campaign ?? null,
    utmContent: e.utm?.content ?? null,
    props: e.props,
  });
  return new NextResponse(null, { status: 204 });
}
