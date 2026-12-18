import Link from "next/link";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { ActionButton, SimpleForm } from "@/components/admin/SimpleForm";
import { setSeasonPinned, updateCharmStock } from "@/lib/admin/actions";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { getCurrentSeason } from "@/lib/data/menu";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatDate } from "@/lib/money";

export const dynamic = "force-dynamic";

/** Seasons switch automatically on their dates; "pin" overrides that for previews or extensions. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("seasons:edit", locale);
  const t = getDict(locale);
  const ar = locale === "ar";
  const [seasons, stocks, live] = await Promise.all([
    db.select().from(s.seasons).orderBy(asc(s.seasons.startsAt)),
    db.select().from(s.charmStock),
    getCurrentSeason(),
  ]);
  const field = "mt-1 h-11 w-24 rounded-lg border border-line bg-white/70 px-2 num";
  return (
    <ul className="mx-auto max-w-3xl space-y-6">
      {seasons.map((se) => {
        const stock = stocks.find((x) => x.seasonId === se.id);
        const isLive = live?.season.id === se.id;
        return (
          <li key={se.id} className="rounded-2xl border border-line p-5" style={{ borderInlineStartColor: se.accent, borderInlineStartWidth: 6 }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="serif text-3xl">{ar ? se.nameAr : se.nameEn}</h2>
                <p className="num text-sm text-ink-soft">
                  {formatDate(se.startsAt, locale)} – {formatDate(se.endsAt, locale)} · {isLive ? t.admin.seasons.active : t.admin.seasons.scheduled}
                </p>
              </div>
              <div className="flex gap-2">
                <Link href={`/${locale}/season/${se.slug}`} target="_blank" className="flex min-h-11 items-center rounded-full border border-line px-4 text-sm">
                  {ar ? "معاينة" : "Preview"}
                </Link>
                <ActionButton action={setSeasonPinned.bind(null, se.id, !se.pinned)} label={se.pinned ? t.admin.seasons.unpin : t.admin.seasons.pin} className="min-h-11 rounded-full bg-ink px-4 text-sm text-paper" />
              </div>
            </div>
            {se.scene.lidCharm !== "none" && (
              <SimpleForm action={updateCharmStock} savedLabel="✓" className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="seasonId" value={se.id} />
                <p className="w-full text-sm font-semibold">
                  {t.admin.seasons.charms} · {ar ? se.charmNameAr : se.charmNameEn}
                </p>
                <label className="text-sm">
                  {t.admin.seasons.total}
                  <input name="total" type="number" min="0" defaultValue={stock?.quantityTotal ?? 0} className={`${field} block`} dir="ltr" />
                </label>
                <label className="text-sm">
                  {t.admin.seasons.left}
                  <input name="left" type="number" min="0" defaultValue={stock?.quantityLeft ?? 0} className={`${field} block`} dir="ltr" />
                </label>
                <button className="min-h-11 rounded-full border border-ink px-5 text-sm">{t.admin.seasons.save}</button>
              </SimpleForm>
            )}
          </li>
        );
      })}
    </ul>
  );
}
