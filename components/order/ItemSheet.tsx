"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { ItemPhoto } from "./ItemPhoto";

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
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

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
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <button aria-label={t.item.close} className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className="sheet-up relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-paper pb-[env(safe-area-inset-bottom)] outline-none"
      >
        <div className="sticky top-0 z-10 flex justify-center bg-paper/95 pt-2 pb-1">
          <span className="h-1 w-10 rounded-full bg-line" aria-hidden />
        </div>
        <div className="px-5 pb-28">
          <div className="flex items-start gap-4">
            <ItemPhoto item={item} locale={locale} className="size-24 shrink-0 rounded-xl" sizes="96px" />
            <div className="min-w-0 pt-1">
              <h2 className="serif text-3xl leading-tight">{name}</h2>
              <p className="num mt-1 text-sm text-ink-soft">{formatEGP(item.pricePiasters, locale)}</p>
              {desc && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>}
            </div>
          </div>
          {item.isSeasonal && charm && charm.left > 0 && (
            <p className="mt-4 border-s-2 border-season ps-3 text-sm">{fmt(t.item.charm, { charm: charm.name, n: formatNumber(charm.left, locale) })}</p>
          )}

          {item.groups.map((g) => {
            const mods = item.modifiers.filter((m) => m.groupId === g.id);
            return (
              <fieldset key={g.id} className="mt-6">
                <legend className="flex w-full items-baseline justify-between">
                  <span className="font-semibold">{ar ? g.nameAr : g.nameEn}</span>
                  <span className="label">{g.minSelect > 0 ? t.item.required : t.item.optional}</span>
                </legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {mods.map((m) => {
                    const on = selected.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role={g.maxSelect === 1 ? "radio" : "checkbox"}
                        aria-checked={on}
                        onClick={() => toggle(g.id, m.id, g.maxSelect)}
                        className={`fast flex min-h-12 items-center justify-between gap-2 rounded-xl border px-3 text-start text-sm ${on ? "border-ink bg-blush/50" : "border-line bg-white/40"}`}
                      >
                        <span>{ar ? m.nameAr : m.nameEn}</span>
                        {m.priceDeltaPiasters > 0 && <span className="num text-xs text-ink-soft">+{formatEGP(m.priceDeltaPiasters, locale)}</span>}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <label className="mt-6 block">
            <span className="font-semibold">{t.item.notes}</span>
            <textarea
              value={notes}
              maxLength={200}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.item.notesPlaceholder}
              rows={2}
              className="mt-2 w-full rounded-xl border border-line bg-white/60 p-3 text-base"
            />
          </label>
        </div>

        <div className="fixed inset-x-0 bottom-0 mx-auto flex max-w-lg items-center gap-3 border-t border-line bg-paper px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center rounded-full border border-line" role="group" aria-label={t.item.qty}>
            <button type="button" className="size-12 text-xl" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">
              −
            </button>
            <span className="num w-6 text-center" aria-live="polite">
              {formatNumber(qty, locale)}
            </span>
            <button type="button" className="size-12 text-xl" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+">
              +
            </button>
          </div>
          <button
            type="button"
            disabled={!valid}
            onClick={() => onSubmit({ quantity: qty, modifierIds: selected, notes: notes.trim() })}
            className="fast flex min-h-12 flex-1 items-center justify-between gap-3 rounded-full bg-ink px-5 font-semibold text-paper active:scale-[0.98] disabled:opacity-40"
          >
            <span>{initial ? t.item.update : t.item.add}</span>
            <span className="num font-normal opacity-85">{formatEGP(unit * qty, locale)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
