import Link from "next/link";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { PageHead } from "@/components/admin/PageHead";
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
  return (
    <div className="max-w-4xl">
      <PageHead title={t.admin.nav.seasons} />
      <ul className="space-y-5">
        {seasons.map((se) => {
          const stock = stocks.find((x) => x.seasonId === se.id);
          const isLive = live?.season.id === se.id;
          return (
            <li key={se.id} className={`overflow-hidden rounded-3xl ${isLive ? "bg-olive text-thread" : "bg-paper-deep"}`}>
              {isLive && <div aria-hidden className="knit knit-edge h-10" />}
              <div className="p-5 sm:p-7">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="title text-3xl">{ar ? se.nameAr : se.nameEn}</h2>
                    <p className={`num mt-1.5 ${isLive ? "" : "text-ink-soft"}`}>
                      {formatDate(se.startsAt, locale)} – {formatDate(se.endsAt, locale)}
                    </p>
                    {isLive && <p className="mt-1 font-semibold">{t.admin.seasons.active}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Link href={`/${locale}/season/${se.slug}`} target="_blank" className="btn btn-sm btn-line">
                      {ar ? "معاينة" : "Preview"}
                    </Link>
                    <ActionButton action={setSeasonPinned.bind(null, se.id, !se.pinned)} label={se.pinned ? t.admin.seasons.unpin : t.admin.seasons.pin} className={`btn btn-sm ${isLive ? "btn-thread" : "btn-olive"}`} />
                  </div>
                </div>
                {se.scene.lidCharm !== "none" && (
                  <SimpleForm action={updateCharmStock} savedLabel="✓" className="mt-6 flex flex-wrap items-end gap-3 [&_.field]:bg-paper">
                    <input type="hidden" name="seasonId" value={se.id} />
                    <p className="w-full font-semibold">
                      {t.admin.seasons.charms}: {ar ? se.charmNameAr : se.charmNameEn}
                    </p>
                    <label>
                      {t.admin.seasons.total}
                      <input name="total" type="number" min="0" defaultValue={stock?.quantityTotal ?? 0} className="field num mt-1 !w-28" dir="ltr" />
                    </label>
                    <label>
                      {t.admin.seasons.left}
                      <input name="left" type="number" min="0" defaultValue={stock?.quantityLeft ?? 0} className="field num mt-1 !w-28" dir="ltr" />
                    </label>
                    <button className="btn btn-line">{t.admin.seasons.save}</button>
                  </SimpleForm>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
