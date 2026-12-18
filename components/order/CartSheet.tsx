"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { cart, useCart } from "@/lib/client/cart";
import { track } from "@/lib/client/track";
import { Mascot } from "@/components/ui/Mascot";
import { lineSummary, lineTotal } from "./cart-math";

export function CartSheet({
  locale,
  t,
  items,
  onClose,
  onEdit,
  onAddPairing,
  minOrder,
}: {
  locale: Locale;
  t: Dict;
  items: Map<string, MenuItem>;
  onClose: () => void;
  onEdit: (lineKey: string) => void;
  onAddPairing: (item: MenuItem) => void;
  minOrder: number;
}) {
  const ar = locale === "ar";
  const state = useCart();
  const [promoOpen, setPromoOpen] = useState(!!state.promo);
  const subtotal = state.lines.reduce((s, l) => s + lineTotal(l, items.get(l.itemId)), 0);

  // Exactly one pairing prompt, ever: the first line whose pairing isn't already in the cart.
  const pairing = (() => {
    if (state.pairingAccepted || state.pairingDismissed) return null;
    const inCart = new Set(state.lines.map((l) => l.itemId));
    for (const l of state.lines) {
      const p = items.get(l.itemId)?.pairing;
      const suggestion = p && items.get(p.suggestedItemId);
      if (p && suggestion && !inCart.has(suggestion.id) && !suggestion.soldOut) return { p, suggestion };
    }
    return null;
  })();
  const pairingSlug = pairing?.suggestion.slug;

  useEffect(() => {
    if (pairingSlug) track("pairing_shown", { item: pairingSlug });
  }, [pairingSlug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label={t.item.close} className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={t.cart.title} className="sheet-up relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-paper px-5 pt-4 pb-32">
        <div className="flex items-center justify-between">
          <h2 className="serif text-3xl">{t.cart.title}</h2>
          <button onClick={onClose} className="min-h-11 px-2 text-sm underline underline-offset-4">
            {t.item.close}
          </button>
        </div>

        {state.lines.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center text-ink-soft">
            <Mascot mood="idle" className="h-28 w-28 text-ink" />
            <p className="mt-4">{t.cart.empty}</p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {state.lines.map((l) => {
              const item = items.get(l.itemId);
              if (!item) return null;
              return (
                <li key={l.key} className="flex items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="serif text-xl leading-tight">{ar ? item.nameAr : item.nameEn}</p>
                    <p className="text-xs text-ink-soft">{lineSummary(l, item, ar, item.defaults)}</p>
                    {l.notes && <p className="text-xs text-ink-soft">“{l.notes}”</p>}
                    <div className="mt-1 flex gap-4 text-sm">
                      <button className="min-h-11 underline underline-offset-4" onClick={() => onEdit(l.key)}>
                        {t.cart.edit}
                      </button>
                      <button className="min-h-11 underline underline-offset-4" onClick={() => cart.remove(l.key)}>
                        {t.cart.remove}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="num text-sm">{formatEGP(lineTotal(l, item), locale)}</span>
                    <div className="flex items-center rounded-full border border-line">
                      <button className="size-11" aria-label="−" onClick={() => (l.quantity > 1 ? cart.update(l.key, { quantity: l.quantity - 1 }) : cart.remove(l.key))}>
                        −
                      </button>
                      <span className="num w-5 text-center text-sm">{formatNumber(l.quantity, locale)}</span>
                      <button className="size-11" aria-label="+" onClick={() => cart.update(l.key, { quantity: Math.min(20, l.quantity + 1) })}>
                        +
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {pairing && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sand/60 p-4">
            <p className="flex-1 text-sm">
              {ar ? pairing.p.headlineAr : pairing.p.headlineEn}
              <span className="num block text-xs text-ink-soft">+{formatEGP(pairing.suggestion.pricePiasters, locale)}</span>
            </p>
            <button className="min-h-11 rounded-full bg-ink px-4 text-sm text-paper" onClick={() => onAddPairing(pairing.suggestion)}>
              {t.cart.pairingAdd}
            </button>
            <button className="min-h-11 px-2 text-sm underline underline-offset-4" onClick={() => cart.dismissPairing()}>
              {t.cart.pairingNo}
            </button>
          </div>
        )}

        {state.lines.length > 0 && (
          <div className="mt-4">
            {!promoOpen ? (
              <button className="min-h-11 text-sm underline underline-offset-4" onClick={() => setPromoOpen(true)}>
                {t.cart.promo}
              </button>
            ) : (
              <input
                value={state.promo}
                onChange={(e) => cart.setPromo(e.target.value.toUpperCase().slice(0, 30))}
                placeholder={t.cart.promo}
                aria-label={t.cart.promo}
                className="h-11 w-full rounded-full border border-line bg-white/60 px-4 text-base uppercase"
              />
            )}
          </div>
        )}

        {state.lines.length > 0 && (
          <div className="fixed inset-x-0 bottom-0 mx-auto max-w-lg border-t border-line bg-paper px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {minOrder > subtotal && <p className="num mb-2 text-center text-sm">{fmt(t.checkout.errors.minOrder, { min: formatEGP(minOrder, locale) })}</p>}
            <Link
              href={`/${locale}/checkout`}
              aria-disabled={minOrder > subtotal}
              onClick={(e) => (minOrder > subtotal ? e.preventDefault() : track("checkout_start"))}
              className={`fast flex min-h-14 w-full items-center justify-between rounded-full bg-ink px-6 font-semibold text-paper ${minOrder > subtotal ? "opacity-40" : ""}`}
            >
              <span>{t.cart.checkout}</span>
              <span className="num font-normal opacity-85">{formatEGP(subtotal, locale)}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
