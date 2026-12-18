"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { cart, useCart } from "@/lib/client/cart";
import { getUtm } from "@/lib/client/track";
import { normalizeEgyptPhone } from "@/lib/orders/phone";
import { Mascot } from "@/components/ui/Mascot";
import { lineSummary, lineTotal } from "./cart-math";
import type { Zone } from "./MenuView";

type ErrorKey = keyof Dict["checkout"]["errors"];

export function CheckoutForm({
  locale,
  t,
  items: itemList,
  zones,
  readyIn,
  pickupPoint,
}: {
  locale: Locale;
  t: Dict;
  items: MenuItem[];
  zones: Zone[];
  readyIn: number;
  pickupPoint: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const state = useCart();
  const items = useMemo(() => new Map(itemList.map((i) => [i.id, i])), [itemList]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [fieldErr, setFieldErr] = useState<Partial<Record<"name" | "phone" | "address" | "area", true>>>({});
  const inFlight = useRef(false);

  const mode = state.mode;
  const zone = zones.find((z) => z.id === mode.zoneId);
  const subtotal = state.lines.reduce((s, l) => s + lineTotal(l, items.get(l.itemId)), 0);
  const deliveryFee = mode.channel === "delivery" ? (zone?.feePiasters ?? 0) : 0;
  const estimate = subtotal + deliveryFee;

  if (state.lines.length === 0 && !submitting) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <Mascot mood="idle" className="h-32 w-32" />
        <p className="mt-4 text-ink-soft">{t.cart.empty}</p>
        <Link href={`/${locale}/menu`} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-paper">
          {t.nav.menu}
        </Link>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return; // idempotent button: one request at a time
    const errs: typeof fieldErr = {};
    if (!name.trim()) errs.name = true;
    if (!normalizeEgyptPhone(phone)) errs.phone = true;
    if (mode.channel === "delivery") {
      if (!zone) errs.area = true;
      if (address.trim().length < 3) errs.address = true;
    }
    setFieldErr(errs);
    if (Object.keys(errs).length) {
      setError(errs.phone ? "phone" : errs.name ? "name" : errs.area ? "area" : "address");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setError("offline");
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    const body = {
      idempotencyKey: state.idempotencyKey,
      locale,
      channel: mode.channel,
      tableToken: mode.tableToken ?? null,
      lines: state.lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity, modifierIds: l.modifierIds, notes: l.notes || undefined })),
      name: name.trim(),
      phone,
      notes,
      marketingConsent: consent,
      paymentMethod: "cash",
      deliveryZoneId: mode.channel === "delivery" ? (zone?.id ?? null) : null,
      address: mode.channel === "delivery" ? { line: address.trim(), landmark: landmark.trim() || undefined } : null,
      promoCode: state.promo || null,
      pairingAccepted: state.pairingAccepted,
      utm: getUtm(),
    };
    // Retry through short connection drops with the SAME idempotency key.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
        if (res.ok && data.token) {
          cart.clear();
          router.replace(`/${locale}/order/${data.token}`);
          return;
        }
        if (res.status >= 500 && attempt < 2) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        const map: Record<string, ErrorKey> = {
          paused: "paused",
          sold_out: "soldOut",
          unknown_item: "soldOut",
          min_order: "minOrder",
          promo: "promo",
          area: "area",
          validation: "generic",
        };
        setError(map[data.error ?? ""] ?? "generic");
        break;
      } catch {
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        setError(navigator.onLine ? "generic" : "offline");
      }
    }
    inFlight.current = false;
    setSubmitting(false);
  }

  const cashLabel = mode.channel === "delivery" ? t.checkout.cashDelivery : mode.channel === "dine_in" ? t.checkout.cashTable : t.checkout.cashPickup;
  const input = "mt-1 h-12 w-full rounded-xl border bg-white/60 px-3 text-base";

  return (
    <form onSubmit={submit} noValidate className="space-y-6 pb-36">
      <section aria-labelledby="sum-h">
        <h2 id="sum-h" className="label mb-2">
          {t.checkout.summary}
        </h2>
        <ul className="divide-y divide-line">
          {state.lines.map((l) => {
            const item = items.get(l.itemId);
            if (!item) return null;
            return (
              <li key={l.key} className="flex justify-between gap-3 py-2 text-sm">
                <span>
                  <span className="num">{formatNumber(l.quantity, locale)}×</span> {ar ? item.nameAr : item.nameEn}
                  <span className="block text-xs text-ink-soft">{lineSummary(l, item, ar, item.defaults)}</span>
                </span>
                <span className="num shrink-0">{formatEGP(lineTotal(l, item), locale)}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold">{t.checkout.name}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} className={`${input} ${fieldErr.name ? "border-ink" : "border-line"}`} aria-invalid={!!fieldErr.name} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">{t.checkout.phone}</span>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            maxLength={20}
            placeholder="010 1234 5678"
            className={`${input} text-start ${fieldErr.phone ? "border-ink" : "border-line"}`}
            aria-invalid={!!fieldErr.phone}
            aria-describedby="phone-hint"
          />
          <span id="phone-hint" className="mt-1 block text-xs text-ink-soft">
            {t.checkout.phoneHint}
          </span>
        </label>
      </section>

      {mode.channel === "pickup" && (
        <section>
          <h2 className="label mb-2">{t.checkout.when}</h2>
          <p className="num rounded-xl border border-ink px-3 py-3 text-sm">{fmt(t.checkout.asap, { min: formatNumber(readyIn, locale) })}</p>
          <p className="mt-2 text-xs text-ink-soft">{pickupPoint}</p>
        </section>
      )}

      {mode.channel === "delivery" && (
        <section className="space-y-4">
          <p className="text-sm">
            <span className="font-semibold">{t.checkout.area}: </span>
            {zone ? (ar ? zone.nameAr : zone.nameEn) : <Link href={`/${locale}/menu?mode=delivery`} className="underline">{t.menu.deliveryArea}</Link>}
          </p>
          <label className="block">
            <span className="text-sm font-semibold">{t.checkout.address}</span>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.checkout.addressPlaceholder} autoComplete="street-address" maxLength={200} className={`${input} ${fieldErr.address ? "border-ink" : "border-line"}`} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">{t.checkout.landmark}</span>
            <input value={landmark} onChange={(e) => setLandmark(e.target.value)} maxLength={120} className={`${input} border-line`} />
          </label>
        </section>
      )}

      <label className="block">
        <span className="text-sm font-semibold">{t.checkout.notes}</span>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2} className="mt-1 w-full rounded-xl border border-line bg-white/60 p-3 text-base" />
      </label>

      <section>
        <h2 className="label mb-2">{t.checkout.payment}</h2>
        <div className="space-y-2" role="radiogroup">
          <div role="radio" aria-checked="true" className="flex min-h-12 items-center justify-between rounded-xl border border-ink bg-blush/40 px-3 text-sm">
            <span>{t.checkout.cash}</span>
            <span className="text-ink-soft">{cashLabel}</span>
          </div>
          <div role="radio" aria-checked="false" aria-disabled="true" className="flex min-h-12 items-center justify-between rounded-xl border border-line px-3 text-sm text-ink-soft">
            <span>{t.checkout.card}</span>
            <span>{t.checkout.cardSoon}</span>
          </div>
        </div>
      </section>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-5 accent-[var(--gs-ink)]" />
        {t.checkout.consent}
      </label>

      <section className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span>{t.cart.subtotal}</span>
          <span className="num">{formatEGP(subtotal, locale)}</span>
        </div>
        {deliveryFee > 0 && (
          <div className="flex justify-between">
            <span>{t.checkout.deliveryFee}</span>
            <span className="num">{formatEGP(deliveryFee, locale)}</span>
          </div>
        )}
        {state.promo && (
          <div className="flex justify-between text-ink-soft">
            <span>{t.checkout.discount}</span>
            <span className="num">{state.promo}</span>
          </div>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-lg border-t border-line bg-paper px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {error && (
          <p role="alert" className="num mb-2 text-center text-sm">
            {fmt(t.checkout.errors[error], { min: formatEGP(zone?.minOrderPiasters ?? 0, locale) })}
          </p>
        )}
        <button type="submit" disabled={submitting} className={`fast flex min-h-14 w-full items-center rounded-full bg-ink px-6 font-semibold text-paper disabled:opacity-60 ${submitting ? "justify-center" : "justify-between"}`}>
          {submitting ? (
            <span>{t.checkout.placing}</span>
          ) : (
            <>
              <span>{t.checkout.place}</span>
              <span className="num font-normal opacity-85">{formatEGP(estimate, locale)}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
