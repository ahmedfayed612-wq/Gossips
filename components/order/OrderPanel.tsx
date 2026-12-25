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
import { lineSummary, lineTotal } from "./cart-math";
import { Stepper } from "./Sheet";

type Props = { locale: Locale; t: Dict; items: Map<string, MenuItem>; minOrder: number };

/** What's in the order. Shown beside the menu on wide screens and inside a sheet on phones. */
export function OrderLines({ locale, t, items, onEdit }: Omit<Props, "minOrder"> & { onEdit: (lineKey: string) => void }) {
  const ar = locale === "ar";
  const state = useCart();
  const [promoOpen, setPromoOpen] = useState(!!state.promo);

  // Exactly one pairing prompt, ever: the first line whose pairing isn't already in the order.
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

  if (state.lines.length === 0) return <p className="py-6 text-ink-soft">{t.cart.empty}</p>;

  return (
    <>
      <ul className="divide-y divide-line">
        {state.lines.map((l) => {
          const item = items.get(l.itemId);
          if (!item) return null;
          const summary = lineSummary(l, item, ar, item.defaults);
          return (
            <li key={l.key} className="py-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-bold">{ar ? item.nameAr : item.nameEn}</p>
                <span className="num shrink-0">{formatEGP(lineTotal(l, item), locale)}</span>
              </div>
              {summary && <p className="mt-0.5 text-sm text-ink-soft">{summary}</p>}
              {l.notes && <p className="mt-0.5 text-sm text-ink-soft">“{l.notes}”</p>}
              <div className="mt-2 flex items-center gap-4">
                <Stepper
                  value={l.quantity}
                  label={t.item.qty}
                  format={(n) => formatNumber(n, locale)}
                  onChange={(n) => (n < 1 ? cart.remove(l.key) : cart.update(l.key, { quantity: Math.min(20, n) }))}
                />
                <button className="link min-h-11 text-sm" onClick={() => onEdit(l.key)}>
                  {t.cart.edit}
                </button>
                <button className="link min-h-11 text-sm" onClick={() => cart.remove(l.key)}>
                  {t.cart.remove}
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {pairing && (
        <div className="mt-2 rounded-2xl bg-paper-deep p-4">
          <p className="font-semibold">{ar ? pairing.p.headlineAr : pairing.p.headlineEn}</p>
          <p className="num text-sm text-ink-soft">
            {ar ? pairing.suggestion.nameAr : pairing.suggestion.nameEn}, +{formatEGP(pairing.suggestion.pricePiasters, locale)}
          </p>
          <div className="mt-3 flex items-center gap-4">
            <button
              className="btn btn-sm btn-olive"
              onClick={() => {
                cart.add({ itemId: pairing.suggestion.id, quantity: 1, modifierIds: pairing.suggestion.defaults, notes: "" });
                cart.acceptPairing();
                track("pairing_accepted", { item: pairing.suggestion.slug });
              }}
            >
              {t.cart.pairingAdd}
            </button>
            <button className="link min-h-11 text-sm" onClick={() => cart.dismissPairing()}>
              {t.cart.pairingNo}
            </button>
          </div>
        </div>
      )}

      {promoOpen ? (
        <input value={state.promo} onChange={(e) => cart.setPromo(e.target.value.toUpperCase().slice(0, 30))} placeholder={t.cart.promo} aria-label={t.cart.promo} className="field mt-4 uppercase placeholder:normal-case" />
      ) : (
        <button className="link mt-2 min-h-11 text-sm" onClick={() => setPromoOpen(true)}>
          {t.cart.promo}
        </button>
      )}
    </>
  );
}

export function CheckoutLink({ locale, t, items, minOrder }: Props) {
  const state = useCart();
  const subtotal = state.lines.reduce((s, l) => s + lineTotal(l, items.get(l.itemId)), 0);
  if (state.lines.length === 0) return null;
  if (minOrder > subtotal) return <p className="num py-2 text-center">{fmt(t.checkout.errors.minOrder, { min: formatEGP(minOrder, locale) })}</p>;
  return (
    <Link href={`/${locale}/checkout`} onClick={() => track("checkout_start")} className="btn btn-olive w-full justify-between">
      <span>{t.cart.checkout}</span>
      <span className="num font-normal">{formatEGP(subtotal, locale)}</span>
    </Link>
  );
}
