import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Wordmark } from "@/components/ui/Wordmark";
import { PrintButton } from "@/components/admin/PrintButton";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { qrLinks, qrSvg, siteOrigin } from "@/lib/qr";

export const dynamic = "force-dynamic";

function Card({ title, label, sub, svg, corners }: { title: string; label: string; sub: string; svg: string; corners: [string, string] }) {
  return (
    <div className="relative flex h-[148mm] w-[105mm] break-inside-avoid flex-col items-center justify-between overflow-hidden bg-sand p-[9mm] text-ink print:break-after-page">
      <p className="micro absolute start-[6mm] top-[6mm]">{corners[0]}</p>
      <p className="micro absolute end-[6mm] top-[6mm] text-end">{corners[1]}</p>
      <Wordmark className="mt-[8mm] h-[7mm] w-auto" />
      <div className="text-center">
        <p className="serif text-[26pt] leading-none">{title}</p>
        <p className="display num mt-[3mm] text-[20pt]" dir="ltr">
          {label}
        </p>
      </div>
      <div className="size-[52mm]" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="micro">{sub}</p>
    </div>
  );
}

/** Printable A6 QR cards in the Gossips style. "Save as PDF" from the print dialog exports them. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("tables:edit", locale);
  const t = getDict(locale);
  const origin = await siteOrigin();
  const tables = await db.select().from(s.diningTables).where(eq(s.diningTables.active, true)).orderBy(asc(s.diningTables.createdAt));
  const cards = await Promise.all(tables.map(async (tb) => ({ id: tb.id, label: tb.label, svg: await qrSvg(qrLinks.table(origin, tb.qrToken, tb.label)) })));
  const cup = await qrSvg(qrLinks.cupSticker(origin));
  const counter = await qrSvg(qrLinks.counterSign(origin));
  return (
    <div>
      <div className="no-print mb-4 flex gap-3">
        <PrintButton label={t.admin.tables.print} />
      </div>
      <div className="flex flex-wrap gap-4 print:block">
        {cards.map((c) => (
          <Card key={c.id} title={t.admin.tables.scan} label={c.label} sub="GO FAST. / SIP SLOW." svg={c.svg} corners={["NO QUEUE / NO APP", "ORDER FROM / YOUR TABLE"]} />
        ))}
        <Card title={t.admin.tables.skip} label="" sub={t.admin.tables.cupSticker} svg={cup} corners={["SKIP THE LINE /", "NEXT TIME"]} />
        <Card title={t.hero.skip} label="" sub={t.admin.tables.counterSign} svg={counter} corners={["SCAN / ORDER / PICK UP", "SHOW YOUR CODE /"]} />
      </div>
    </div>
  );
}
