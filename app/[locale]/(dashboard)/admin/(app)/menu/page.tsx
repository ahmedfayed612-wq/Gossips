import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { MenuManager } from "@/components/admin/MenuManager";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("menu:edit", locale);
  const [cats, items] = await Promise.all([
    db.select().from(s.menuCategories).orderBy(asc(s.menuCategories.sort)),
    db.select().from(s.menuItems).orderBy(asc(s.menuItems.sort)),
  ]);
  const categories = cats.map((c) => ({
    id: c.id,
    nameEn: c.nameEn,
    nameAr: c.nameAr,
    items: items.filter((i) => i.categoryId === c.id).map((i) => ({ id: i.id, nameEn: i.nameEn, nameAr: i.nameAr, pricePiasters: i.pricePiasters, soldOut: i.soldOut, photoUrl: i.photoUrl })),
  }));
  return <MenuManager categories={categories} t={getDict(locale)} locale={locale} />;
}
