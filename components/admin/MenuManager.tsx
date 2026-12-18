"use client";
import { useActionState, useState, useTransition } from "react";
import { createItem, setSoldOut, updateItem } from "@/lib/admin/actions";
import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP } from "@/lib/money";

type Item = { id: string; nameEn: string; nameAr: string; pricePiasters: number; soldOut: boolean; photoUrl: string | null };
type Cat = { id: string; nameEn: string; nameAr: string; items: Item[] };

function Row({ item, t, locale }: { item: Item; t: Dict; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [state, action, saving] = useActionState(updateItem, null);
  const field = "mt-1 h-11 w-full rounded-lg border border-line bg-white/70 px-2 text-base";
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <button className="min-h-11 flex-1 text-start" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <span className="font-semibold">{locale === "ar" ? item.nameAr : item.nameEn}</span>
          <span className="num ms-2 text-sm text-ink-soft">{formatEGP(item.pricePiasters, locale)}</span>
        </button>
        <button
          disabled={pending}
          onClick={() => start(async () => void (await setSoldOut(item.id, !item.soldOut)))}
          className={`min-h-11 w-28 rounded-full text-sm ${item.soldOut ? "bg-ink text-paper" : "border border-line"}`}
          aria-pressed={item.soldOut}
        >
          {item.soldOut ? t.admin.menu.soldOut : t.admin.menu.available}
        </button>
      </div>
      {open && (
        <form action={action} className="mt-3 grid gap-3 rounded-xl bg-sand/40 p-3 sm:grid-cols-2">
          <input type="hidden" name="id" value={item.id} />
          <label className="text-sm">
            {t.admin.menu.nameEn}
            <input name="nameEn" defaultValue={item.nameEn} className={field} dir="ltr" />
          </label>
          <label className="text-sm">
            {t.admin.menu.nameAr}
            <input name="nameAr" defaultValue={item.nameAr} className={field} dir="rtl" />
          </label>
          <label className="text-sm">
            {t.admin.menu.price}
            <input name="pricePounds" type="number" step="0.5" min="0" defaultValue={item.pricePiasters / 100} className={`${field} num`} dir="ltr" />
          </label>
          <label className="text-sm">
            {t.admin.menu.photo}
            <input name="photoUrl" defaultValue={item.photoUrl ?? ""} placeholder="/demo/… or https://…" className={field} dir="ltr" />
          </label>
          <div className="flex items-center gap-3 sm:col-span-2">
            <button disabled={saving} className="min-h-11 rounded-full bg-ink px-6 text-paper disabled:opacity-60">
              {t.admin.menu.save}
            </button>
            {state?.ok && <span className="text-sm">{t.admin.menu.saved}</span>}
            {state && !state.ok && <span className="text-sm">{state.error}</span>}
          </div>
        </form>
      )}
    </li>
  );
}

export function MenuManager({ categories, t, locale }: { categories: Cat[]; t: Dict; locale: Locale }) {
  const [state, action, saving] = useActionState(createItem, null);
  const field = "mt-1 h-11 w-full rounded-lg border border-line bg-white/70 px-2 text-base";
  return (
    <div className="mx-auto max-w-3xl">
      {categories.map((c) => (
        <section key={c.id} className="mb-8">
          <h2 className="micro">{locale === "ar" ? c.nameAr : c.nameEn}</h2>
          <ul className="divide-y divide-line">
            {c.items.map((i) => (
              <Row key={i.id} item={i} t={t} locale={locale} />
            ))}
          </ul>
        </section>
      ))}
      <form action={action} className="grid gap-3 rounded-2xl border border-line p-4 sm:grid-cols-2">
        <h2 className="serif text-2xl sm:col-span-2">{t.admin.menu.newItem}</h2>
        <label className="text-sm">
          {t.admin.menu.category}
          <select name="categoryId" className={field}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {locale === "ar" ? c.nameAr : c.nameEn}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          {t.admin.menu.price}
          <input name="pricePounds" type="number" step="0.5" min="0" required className={`${field} num`} dir="ltr" />
        </label>
        <label className="text-sm">
          {t.admin.menu.nameEn}
          <input name="nameEn" required className={field} dir="ltr" />
        </label>
        <label className="text-sm">
          {t.admin.menu.nameAr}
          <input name="nameAr" required className={field} dir="rtl" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="isDrink" defaultChecked className="size-5" /> {locale === "ar" ? "مشروب (يحسب في كارت Sips)" : "Drink (earns Sips stamps)"}
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <button disabled={saving} className="min-h-11 rounded-full bg-ink px-6 text-paper">
            {t.admin.menu.save}
          </button>
          {state?.ok && <span className="text-sm">{t.admin.menu.saved}</span>}
        </div>
      </form>
    </div>
  );
}
