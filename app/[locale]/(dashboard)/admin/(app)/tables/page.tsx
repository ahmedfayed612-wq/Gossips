import Link from "next/link";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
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
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href={`/${locale}/admin/tables/print`} className="flex min-h-12 items-center rounded-full bg-ink px-6 text-paper">
          {t.admin.tables.print}
        </Link>
        <SimpleForm action={addTable} savedLabel="✓" className="flex items-end gap-2">
          <label className="text-sm">
            {t.admin.tables.label}
            <input name="label" required maxLength={20} placeholder="T11" className="mt-1 block h-12 w-28 rounded-lg border border-line bg-white/70 px-2" dir="ltr" />
          </label>
          <button className="min-h-12 rounded-full border border-ink px-5">{t.admin.tables.add}</button>
        </SimpleForm>
      </div>
      <ul className="divide-y divide-line">
        {tables.map((tb) => (
          <li key={tb.id} className="flex items-center gap-3 py-3">
            <span className="display num w-16 text-xl" dir="ltr">
              {tb.label}
            </span>
            <a href={qrLinks.table(origin, tb.qrToken, tb.label)} className="min-w-0 flex-1 truncate text-sm text-ink-soft underline" dir="ltr" target="_blank" rel="noreferrer">
              /t/{tb.qrToken}
            </a>
            <ActionButton action={rotateTableToken.bind(null, tb.id)} label={locale === "ar" ? "كود جديد" : "New code"} className="min-h-11 rounded-full border border-line px-4 text-sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}
