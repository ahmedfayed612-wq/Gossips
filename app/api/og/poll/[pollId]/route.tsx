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

/** 9:16 story card for "Pick your favorite" results, in the colors of the Christmas cup. */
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
  const line1 = ar ? "اختياري" : "My pick";
  const line2 = ar ? `${pct}% اختاروا نفس الاختيار` : `${pct}% picked the same`;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "");
  const text = `${label}${line1}${line2}GO&SIPS${site}`;
  const bold = await googleFont("Rubik", text, 700);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#4B4029", color: "#F0D8AE", padding: 90, fontFamily: "Rubik", fontWeight: 700 }}>
        <div style={{ display: "flex", justifyContent: ar ? "flex-end" : "flex-start", fontSize: 64 }}>GO&SIPS</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: ar ? "flex-end" : "flex-start", marginTop: "auto" }}>
          <div style={{ fontSize: 52, color: "#D3BD95" }}>{line1}</div>
          <div style={{ fontSize: 150, lineHeight: 1.05, marginTop: 20, color: "#DE8A5A", textAlign: ar ? "right" : "left" }}>{label}</div>
          <div style={{ fontSize: 52, marginTop: 50 }}>{line2}</div>
        </div>
        <div style={{ display: "flex", justifyContent: ar ? "flex-end" : "flex-start", marginTop: "auto", fontSize: 34, color: "#D3BD95" }}>{site}</div>
      </div>
    ),
    { width: 1080, height: 1920, fonts: bold ? [{ name: "Rubik", data: bold, weight: 700 as const }] : undefined },
  );
}
