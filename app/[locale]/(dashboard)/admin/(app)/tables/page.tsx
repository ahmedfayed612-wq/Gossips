import Link from "next/link";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { PageHead } from "@/components/admin/PageHead";
import { ActionButton, SimpleForm } from "@/components/admin/SimpleForm";
import { addTable, rotateTableToken } from "@/lib/admin/actions";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { qrLinks, siteOrigin } from "@/lib/qr";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("tables:edit", locale);
  const t = getDict(locale);
  const origin = await siteOrigin();
  const tables = await db.select().from(s.diningTables).orderBy(asc(s.diningTables.createdAt));
  return (
    <div className="max-w-4xl">
      <PageHead title={t.admin.nav.tables}>
        <SimpleForm action={addTable} savedLabel="✓" className="flex items-center gap-2">
          <input name="label" required maxLength={20} placeholder="T11" aria-label={t.admin.tables.label} className="field !min-h-11 !w-24" dir="ltr" />
          <button className="btn btn-sm btn-line">{t.admin.tables.add}</button>
        </SimpleForm>
        <Link href={`/${locale}/admin/tables/print`} className="btn btn-sm btn-olive">
          {t.admin.tables.print}
        </Link>
      </PageHead>
      <ul className="divide-y divide-line border-t border-line">
        {tables.map((tb) => (
          <li key={tb.id} className="flex items-center gap-3 py-3">
            <span className="num w-16 text-2xl font-bold" dir="ltr">
              {tb.label}
            </span>
            <a href={qrLinks.table(origin, tb.qrToken, tb.label)} className="min-w-0 flex-1 link truncate text-ink-soft" dir="ltr" target="_blank" rel="noreferrer">
              /t/{tb.qrToken}
            </a>
            <ActionButton action={rotateTableToken.bind(null, tb.id)} label={locale === "ar" ? "كود جديد" : "New code"} className="btn btn-sm btn-line" />
          </li>
        ))}
      </ul>
    </div>
  );
}
