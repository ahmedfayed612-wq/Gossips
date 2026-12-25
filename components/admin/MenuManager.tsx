"use client";
import Image from "next/image";
import { useActionState, useMemo, useState, useTransition } from "react";
import { createItem, setSoldOut, updateItem } from "@/lib/admin/actions";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { PageHead } from "./PageHead";

type Item = { id: string; nameEn: string; nameAr: string; pricePiasters: number; soldOut: boolean; photoUrl: string | null };
type Cat = { id: string; nameEn: string; nameAr: string; items: Item[] };

const Label = ({ text, children }: { text: string; children: React.ReactNode }) => (
  <label className="block font-semibold [&_.field]:mt-1.5 [&_.field]:font-normal">
    {text}
    {children}
  </label>
);

function Row({ item, t, locale }: { item: Item; t: Dict; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [state, action, saving] = useActionState(updateItem, null);
  return (
    <li className="py-1.5">
      <div className="flex items-center gap-3 sm:gap-5">
        <button className="flex min-h-14 min-w-0 flex-1 items-center gap-4 rounded-xl text-start hover:bg-paper-deep" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {item.photoUrl?.startsWith("/") && (
            <span className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-olive">
              <Image src={item.photoUrl} alt="" fill sizes="44px" className="object-cover" />
            </span>
          )}
          <span className={`min-w-0 flex-1 font-semibold ${item.soldOut ? "text-ink-soft line-through" : ""}`}>{locale === "ar" ? item.nameAr : item.nameEn}</span>
          <span className="num shrink-0">{formatEGP(item.pricePiasters, locale)}</span>
        </button>
        <button
          role="switch"
          aria-checked={!item.soldOut}
          aria-label={locale === "ar" ? item.nameAr : item.nameEn}
          disabled={pending}
          onClick={() => start(async () => void (await setSoldOut(item.id, !item.soldOut)))}
          className="flex min-h-11 w-32 shrink-0 items-center gap-2.5 text-sm disabled:opacity-50"
        >
          <span aria-hidden className={`fast flex h-7 w-12 shrink-0 items-center rounded-full p-1 ${item.soldOut ? "bg-rust" : "justify-end bg-olive"}`}>
            <span className="size-5 rounded-full bg-paper" />
          </span>
          <span className={item.soldOut ? "font-semibold text-rust" : ""}>{item.soldOut ? t.admin.menu.soldOut : t.admin.menu.available}</span>
        </button>
      </div>
      {open && (
        <form action={action} className="mt-2 mb-4 grid gap-4 rounded-2xl bg-paper-deep p-5 sm:grid-cols-2 [&_.field]:bg-paper">
          <input type="hidden" name="id" value={item.id} />
          <Label text={t.admin.menu.nameEn}>
            <input name="nameEn" defaultValue={item.nameEn} className="field" dir="ltr" />
          </Label>
          <Label text={t.admin.menu.nameAr}>
            <input name="nameAr" defaultValue={item.nameAr} className="field" dir="rtl" />
          </Label>
          <Label text={t.admin.menu.price}>
            <input name="pricePounds" type="number" step="0.5" min="0" defaultValue={item.pricePiasters / 100} className="field num" dir="ltr" />
          </Label>
          <Label text={t.admin.menu.photo}>
            <input name="photoUrl" defaultValue={item.photoUrl ?? ""} placeholder="/menu/ice-latte.webp" className="field" dir="ltr" />
          </Label>
          <div className="flex items-center gap-4 sm:col-span-2">
            <button disabled={saving} className="btn btn-sm btn-olive">
              {t.admin.menu.save}
            </button>
            <span role="status">{state?.ok ? t.admin.menu.saved : state ? state.error : ""}</span>
          </div>
        </form>
      )}
    </li>
  );
}

export function MenuManager({ categories, t, locale }: { categories: Cat[]; t: Dict; locale: Locale }) {
  const [state, action, saving] = useActionState(createItem, null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => categories.map((c) => ({ ...c, items: q ? c.items.filter((i) => `${i.nameEn} ${i.nameAr}`.toLowerCase().includes(q)) : c.items })).filter((c) => c.items.length),
    [categories, q],
  );
  const soldOut = categories.reduce((n, c) => n + c.items.filter((i) => i.soldOut).length, 0);
  return (
    <div className="max-w-4xl">
      <PageHead title={t.admin.nav.menu}>
        {soldOut > 0 && <p className="num font-semibold text-rust">{fmt(t.admin.menu.count, { n: formatNumber(soldOut, locale) })}</p>}
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.admin.menu.search} aria-label={t.admin.menu.search} className="field !min-h-11 !w-56" />
        <button onClick={() => setAdding((v) => !v)} aria-expanded={adding} className="btn btn-sm btn-olive">
          {t.admin.menu.newItem}
        </button>
      </PageHead>

      {adding && (
        <form action={action} className="mb-10 grid gap-4 rounded-3xl bg-paper-deep p-5 sm:grid-cols-2 sm:p-7 [&_.field]:bg-paper">
          <Label text={t.admin.menu.nameEn}>
            <input name="nameEn" required className="field" dir="ltr" />
          </Label>
          <Label text={t.admin.menu.nameAr}>
            <input name="nameAr" required className="field" dir="rtl" />
          </Label>
          <Label text={t.admin.menu.category}>
            <select name="categoryId" className="field">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ar" ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
          </Label>
          <Label text={t.admin.menu.price}>
            <input name="pricePounds" type="number" step="0.5" min="0" required className="field num" dir="ltr" />
          </Label>
          <label className="flex min-h-11 items-center gap-3 sm:col-span-2">
            <input type="checkbox" name="isDrink" defaultChecked className="size-6 accent-[var(--gs-olive)]" /> {t.admin.menu.drink}
          </label>
          <div className="flex items-center gap-4 sm:col-span-2">
            <button disabled={saving} className="btn btn-olive">
              {t.admin.menu.add}
            </button>
            <span role="status">{state?.ok ? t.admin.menu.saved : state ? state.error : ""}</span>
          </div>
        </form>
      )}

      {shown.length === 0 && <p className="py-10 text-lg">{t.admin.menu.none}</p>}
      {shown.map((c) => (
        <section key={c.id} className="mb-10">
          <h2 className="text-xl font-bold">{locale === "ar" ? c.nameAr : c.nameEn}</h2>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {c.items.map((i) => (
              <Row key={i.id} item={i} t={t} locale={locale} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
