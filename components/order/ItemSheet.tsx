"use client";
import { useMemo, useState } from "react";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { ItemPhoto } from "./ItemPhoto";
import { Sheet, Stepper } from "./Sheet";

export type SheetResult = { quantity: number; modifierIds: string[]; notes: string };

export function ItemSheet({
  item,
  locale,
  t,
  charm,
  initial,
  onClose,
  onSubmit,
}: {
  item: MenuItem;
  locale: Locale;
  t: Dict;
  charm: { name: string; left: number } | null;
  initial?: SheetResult;
  onClose: () => void;
  onSubmit: (r: SheetResult) => void;
}) {
  const ar = locale === "ar";
  const [selected, setSelected] = useState<string[]>(initial?.modifierIds ?? item.defaults);
  const [qty, setQty] = useState(initial?.quantity ?? 1);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const unit = useMemo(
    () => item.pricePiasters + item.modifiers.filter((m) => selected.includes(m.id)).reduce((s, m) => s + m.priceDeltaPiasters, 0),
    [item, selected],
  );
  const valid = item.groups.every((g) => {
    const n = item.modifiers.filter((m) => m.groupId === g.id && selected.includes(m.id)).length;
    return n >= g.minSelect && n <= g.maxSelect;
  });

  function toggle(groupId: string, modId: string, max: number) {
    setSelected((cur) => {
      const inGroup = item.modifiers.filter((m) => m.groupId === groupId).map((m) => m.id);
      if (max === 1) {
        const group = item.groups.find((g) => g.id === groupId)!;
        if (cur.includes(modId) && group.minSelect === 0) return cur.filter((id) => id !== modId);
        return [...cur.filter((id) => !inGroup.includes(id)), modId];
      }
      if (cur.includes(modId)) return cur.filter((id) => id !== modId);
      if (cur.filter((id) => inGroup.includes(id)).length >= max) return cur;
      return [...cur, modId];
    });
  }

  const name = ar ? item.nameAr : item.nameEn;
  const desc = ar ? item.descriptionAr : item.descriptionEn;

  return (
    <Sheet
      label={name}
      closeLabel={t.item.close}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-3">
          <Stepper value={qty} label={t.item.qty} format={(n) => formatNumber(n, locale)} onChange={(n) => setQty(Math.max(1, Math.min(20, n)))} />
          <button type="button" disabled={!valid} onClick={() => onSubmit({ quantity: qty, modifierIds: selected, notes: notes.trim() })} className="btn btn-olive min-w-0 flex-1 justify-between !px-4 whitespace-nowrap sm:!px-6">
            <span>{initial ? t.item.update : t.item.add}</span>
            <span className="num font-normal">{formatEGP(unit * qty, locale)}</span>
          </button>
        </div>
      }
    >
      <ItemPhoto item={item} locale={locale} className="aspect-[16/11] w-full" sizes="32rem" priority />
      <div className="px-5 pt-6 pb-8">
        <h2 className="title pe-12 text-3xl">{name}</h2>
        {desc && <p className="mt-2 leading-relaxed text-ink-soft">{desc}</p>}
        <p className="num mt-2 text-lg">{formatEGP(item.pricePiasters, locale)}</p>
        {item.isSeasonal && charm && charm.left > 0 && <p className="mt-3">{fmt(t.item.charm, { charm: charm.name, n: formatNumber(charm.left, locale) })}</p>}

        {item.groups.map((g) => (
          <fieldset key={g.id} className="mt-7">
            <legend className="flex w-full items-baseline justify-between gap-3">
              <span className="text-lg font-bold">{ar ? g.nameAr : g.nameEn}</span>
              <span className="text-sm text-ink-soft">{g.minSelect > 0 ? t.item.required : t.item.optional}</span>
            </legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {item.modifiers
                .filter((m) => m.groupId === g.id)
                .map((m) => {
                  const on = selected.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role={g.maxSelect === 1 ? "radio" : "checkbox"}
                      aria-checked={on}
                      onClick={() => toggle(g.id, m.id, g.maxSelect)}
                      className={`fast flex min-h-13 flex-wrap items-center justify-between gap-x-2 rounded-xl px-4 py-2 text-start ${on ? "bg-olive font-semibold text-thread" : "bg-paper-deep hover:bg-[color-mix(in_oklab,var(--gs-paper-deep)_85%,var(--gs-ink))]"}`}
                    >
                      <span>{ar ? m.nameAr : m.nameEn}</span>
                      {m.priceDeltaPiasters > 0 && <span className="num text-sm font-normal">+{formatEGP(m.priceDeltaPiasters, locale)}</span>}
                    </button>
                  );
                })}
            </div>
          </fieldset>
        ))}

        <label className="mt-7 block">
          <span className="text-lg font-bold">{t.item.notes}</span>
          <textarea value={notes} maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder={t.item.notesPlaceholder} rows={2} className="field mt-3" />
        </label>
      </div>
    </Sheet>
  );
}
