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

function Card({ title, label, sub, svg }: { title: string; label: string; sub: string; svg: string }) {
  return (
    <div className="flex h-[148mm] w-[105mm] break-inside-avoid flex-col overflow-hidden bg-olive text-thread [print-color-adjust:exact] print:break-after-page">
      <div className="knit knit-deer h-[26mm] shrink-0 [print-color-adjust:exact]" />
      <div className="flex flex-1 flex-col items-center justify-between px-[9mm] py-[7mm] text-center">
        <div>
          <p className="title text-[22pt]">{title}</p>
          {label && (
            <p className="num mt-[1.5mm] text-[20pt] font-bold text-deer" dir="ltr">
              {label}
            </p>
          )}
        </div>
        <div className="rounded-[4mm] bg-paper p-[4mm]">
          <div className="size-[44mm]" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <div className="flex w-full items-center justify-between gap-[4mm]">
          <Wordmark className="h-[7mm]" />
          <p className="text-[9pt]">{sub}</p>
        </div>
      </div>
    </div>
  );
}

/** Printable A6 QR cards that match the Christmas cup. "Save as PDF" from the print dialog exports them. */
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
          <Card key={c.id} title={t.admin.tables.scan} label={c.label} sub={t.admin.tables.skip} svg={c.svg} />
        ))}
        <Card title={t.admin.tables.skip} label="" sub={t.space.pickup} svg={cup} />
        <Card title={t.hero.skip} label="" sub={t.ways.pickup.name} svg={counter} />
      </div>
    </div>
  );
}
