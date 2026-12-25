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
      <div className="max-w-md py-10">
        <p className="text-lg">{t.cart.empty}</p>
        <Link href={`/${locale}/menu`} className="btn btn-olive mt-6">
          {t.cart.browse}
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

  const legend = "text-xl font-bold";

  return (
    <form onSubmit={submit} noValidate className="pb-40 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-20 lg:pb-20">
      <div className="space-y-10">
        <section className="space-y-5">
          <label className="block">
            <span className="font-semibold">{t.checkout.name}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} className="field mt-2" aria-invalid={!!fieldErr.name} />
          </label>
          <label className="block">
            <span className="font-semibold">{t.checkout.phone}</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              maxLength={20}
              placeholder="010 1234 5678"
              className="field mt-2 rtl:text-right"
              aria-invalid={!!fieldErr.phone}
              aria-describedby="phone-hint"
            />
            <span id="phone-hint" className="mt-1.5 block text-sm text-ink-soft">
              {t.checkout.phoneHint}
            </span>
          </label>
        </section>

        {mode.channel === "pickup" && (
          <section>
            <h2 className={legend}>{t.checkout.when}</h2>
            <p className="num mt-2">{fmt(t.checkout.asap, { min: formatNumber(readyIn, locale) })}</p>
            <p className="text-ink-soft">{pickupPoint}</p>
          </section>
        )}

        {mode.channel === "delivery" && (
          <section className="space-y-5">
            <p>
              <span className="font-semibold">{t.checkout.area}: </span>
              {zone ? (
                ar ? (
                  zone.nameAr
                ) : (
                  zone.nameEn
                )
              ) : (
                <Link href={`/${locale}/menu?mode=delivery`} className="link">
                  {t.menu.deliveryArea}
                </Link>
              )}
            </p>
            <label className="block">
              <span className="font-semibold">{t.checkout.address}</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.checkout.addressPlaceholder} autoComplete="street-address" maxLength={200} className="field mt-2" aria-invalid={!!fieldErr.address} />
            </label>
            <label className="block">
              <span className="font-semibold">{t.checkout.landmark}</span>
              <input value={landmark} onChange={(e) => setLandmark(e.target.value)} maxLength={120} className="field mt-2" />
            </label>
          </section>
        )}

        <label className="block">
          <span className="font-semibold">{t.checkout.notes}</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} rows={2} className="field mt-2" />
        </label>

        <section>
          <h2 className={legend}>{t.checkout.payment}</h2>
          <div className="mt-3 space-y-2" role="radiogroup" aria-label={t.checkout.payment}>
            <div role="radio" aria-checked="true" className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 rounded-xl bg-olive px-4 py-2 text-thread">
              <span className="font-semibold">{t.checkout.cash}</span>
              <span>{cashLabel}</span>
            </div>
            <div role="radio" aria-checked="false" aria-disabled="true" className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 rounded-xl bg-paper-deep px-4 py-2 text-ink-soft">
              <span>{t.checkout.card}</span>
              <span>{t.checkout.cardSoon}</span>
            </div>
          </div>
        </section>

        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-6 shrink-0 accent-[var(--gs-olive)]" />
          {t.checkout.consent}
        </label>
      </div>

      <section aria-labelledby="sum-h" className="mt-12 overflow-hidden rounded-3xl bg-paper-deep lg:sticky lg:top-8 lg:mt-0">
        <div aria-hidden className="knit knit-edge h-11" />
        <div className="p-6">
          <h2 id="sum-h" className={legend}>
            {t.checkout.summary}
          </h2>
          <ul className="mt-3 divide-y divide-line">
            {state.lines.map((l) => {
              const item = items.get(l.itemId);
              if (!item) return null;
              const summary = lineSummary(l, item, ar, item.defaults);
              return (
                <li key={l.key} className="flex justify-between gap-4 py-3">
                  <span>
                    <span className="num">{formatNumber(l.quantity, locale)}×</span> {ar ? item.nameAr : item.nameEn}
                    {summary && <span className="block text-sm text-ink-soft">{summary}</span>}
                  </span>
                  <span className="num shrink-0">{formatEGP(lineTotal(l, item), locale)}</span>
                </li>
              );
            })}
          </ul>
          <dl className="mt-2 space-y-1.5 border-t border-line pt-4">
            {deliveryFee > 0 && (
              <>
                <Line label={t.cart.subtotal} value={formatEGP(subtotal, locale)} />
                <Line label={t.checkout.deliveryFee} value={formatEGP(deliveryFee, locale)} />
              </>
            )}
            {state.promo && <Line label={t.checkout.discount} value={state.promo} />}
            <div className="flex justify-between gap-4 text-xl font-bold">
              <dt>{t.checkout.total}</dt>
              <dd className="num">{formatEGP(estimate, locale)}</dd>
            </div>
          </dl>
          {/* On phones the button sticks to the bottom of the screen; on wide screens it closes the summary. */}
          <div className="fixed inset-x-0 bottom-0 z-30 bg-paper px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-1px_0_var(--gs-line)] lg:static lg:mt-6 lg:bg-transparent lg:p-0 lg:shadow-none">
            {error && (
              <p role="alert" className="num mb-3 font-medium text-rust">
                {fmt(t.checkout.errors[error], { min: formatEGP(zone?.minOrderPiasters ?? 0, locale) })}
              </p>
            )}
            <button type="submit" disabled={submitting} className={`btn btn-olive w-full ${submitting ? "" : "justify-between"}`}>
              {submitting ? (
                t.checkout.placing
              ) : (
                <>
                  <span>{t.checkout.place}</span>
                  <span className="num font-normal">{formatEGP(estimate, locale)}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  );
}
