import { ImageResponse } from "next/og";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { getPollResults } from "@/lib/data/menu";

export const dynamic = "force-dynamic";

async function googleFont(family: string, text: string, weight = 400): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** 9:16 story card for "Pick your favorite" results, in Gossips style. */
export async function GET(req: Request, { params }: { params: Promise<{ pollId: string }> }) {
  const { pollId } = await params;
  const url = new URL(req.url);
  const optionId = url.searchParams.get("option") ?? "";
  const ar = url.searchParams.get("locale") === "ar";
  if (!/^[0-9a-f-]{36}$/.test(pollId)) return new Response("not found", { status: 404 });
  const [poll] = await db.select().from(s.polls).where(eq(s.polls.id, pollId));
  if (!poll) return new Response("not found", { status: 404 });
  const results = await getPollResults(pollId);
  const chosen = results.options.find((o) => o.id === optionId) ?? results.options[0];
  const pct = results.total ? Math.round(((chosen?.votes ?? 0) / results.total) * 100) : 0;
  const label = ar ? chosen?.labelAr : chosen?.labelEn;
  const line1 = ar ? "اختياري" : "MY PICK";
  const line2 = ar ? `${pct}% اختاروا نفس الاختيار` : `${pct}% picked the same`;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");
  const text = `${label}${line1}${line2}GO&SIPS GO FAST. SIP SLOW.${site}`;
  const [serif, arabic, display] = await Promise.all([
    googleFont("Instrument+Serif", text),
    googleFont("Alexandria", text, 400),
    googleFont("Unbounded", text, 500),
  ]);
  const fonts = [
    serif && { name: "Serif", data: serif, weight: 400 as const },
    arabic && { name: "Arabic", data: arabic, weight: 400 as const },
    display && { name: "Display", data: display, weight: 500 as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 500 }[];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#DED0B1", color: "#2B2522", padding: 80, fontFamily: ar ? "Arabic" : "Serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Display", fontSize: 22, letterSpacing: 4, color: "#5A504A" }}>
          <span>PUMPKIN SEASON /</span>
          <span>SIP & SLOW DOWN</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 120, fontFamily: "Display", fontSize: 64, letterSpacing: 6 }}>GO&SIPS</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", marginBottom: "auto" }}>
          <div style={{ fontSize: 40, letterSpacing: ar ? 0 : 8, color: "#5A504A", fontFamily: ar ? "Arabic" : "Display" }}>{line1}</div>
          <div style={{ fontSize: ar ? 120 : 150, lineHeight: 1, marginTop: 30, textAlign: "center", fontFamily: ar ? "Arabic" : "Serif" }}>{label}</div>
          <div style={{ display: "flex", marginTop: 60, background: "#EAB3BB", borderRadius: 999, padding: "24px 48px", fontSize: 44, fontFamily: ar ? "Arabic" : "Serif" }}>{line2}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "Display", fontSize: 36, color: "#5C6148", letterSpacing: 2 }}>
          <span>GO FAST.</span>
          <span>SIP SLOW.</span>
          <span style={{ fontSize: 22, marginTop: 30, color: "#5A504A" }}>{site}</span>
        </div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: fonts.length ? fonts : undefined },
  );
}
