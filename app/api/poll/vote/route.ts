import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema as s } from "@/lib/db";
import { getPollResults } from "@/lib/data/menu";
import { clientIp, rateLimit } from "@/lib/ratelimit";

const body = z.object({ pollId: z.string().uuid(), optionId: z.string().uuid(), deviceId: z.string().max(64) });

/** One vote per device per poll (hashed device id + IP fallback). */
export async function POST(req: Request) {
  if (!(await rateLimit("poll", 20, 600))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation" }, { status: 400 });
  const { pollId, optionId, deviceId } = parsed.data;
  const [opt] = await db
    .select()
    .from(s.pollOptions)
    .innerJoin(s.polls, eq(s.polls.id, s.pollOptions.pollId))
    .where(and(eq(s.pollOptions.id, optionId), eq(s.pollOptions.pollId, pollId), eq(s.polls.active, true)));
  if (!opt) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const voterKey = createHash("sha256").update(`${pollId}:${deviceId || (await clientIp())}`).digest("hex");
  await db.insert(s.pollVotes).values({ pollId, voterKey, optionId }).onConflictDoNothing();
  const [mine] = await db.select().from(s.pollVotes).where(and(eq(s.pollVotes.pollId, pollId), eq(s.pollVotes.voterKey, voterKey)));
  return NextResponse.json({ optionId: mine?.optionId ?? optionId, results: await getPollResults(pollId) });
}
