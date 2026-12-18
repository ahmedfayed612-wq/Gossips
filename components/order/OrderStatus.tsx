"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicOrder } from "@/lib/orders/engine";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber, formatTime } from "@/lib/money";
import { subscribeJson } from "@/lib/realtime";
import { Mascot, type MascotMood } from "@/components/ui/Mascot";

const STEPS = ["placed", "accepted", "preparing", "ready"] as const;

export function OrderStatus({
  locale,
  t,
  token,
  initial,
  whatsapp,
  loyaltyGoal,
  shareUrl,
}: {
  locale: Locale;
  t: Dict;
  token: string;
  initial: PublicOrder;
  whatsapp: string;
  loyaltyGoal: number;
  shareUrl: string;
}) {
  const ar = locale === "ar";
  const [order, setOrder] = useState(initial);
  const prevStatus = useRef(initial.status);

  useEffect(() => {
    const done = ["served", "picked_up", "delivered", "cancelled", "refunded"];
    if (done.includes(order.status)) return;
    // Realtime via the shared interface; it silently falls back to polling.
    return subscribeJson<PublicOrder>(`/api/orders/${token}`, setOrder, { intervalMs: 3000 });
  }, [token, order.status]);

  useEffect(() => {
    if (order.status === "ready" && prevStatus.current !== "ready" && "vibrate" in navigator) navigator.vibrate?.([120, 80, 120]);
    prevStatus.current = order.status;
  }, [order.status]);

  const s = order.status;
  const mood: MascotMood =
    s === "ready" ? "ready" : s === "preparing" || s === "accepted" ? "preparing" : s === "cancelled" || s === "payment_failed" ? "sad" : ["served", "picked_up", "delivered"].includes(s) ? "done" : "placed";
  const stepIndex = STEPS.indexOf(s as (typeof STEPS)[number]);
  const reached = (i: number) => (stepIndex === -1 ? ["served", "picked_up", "delivered", "out_for_delivery"].includes(s) : i <= stepIndex);
  const line =
    s === "ready"
      ? order.channel === "dine_in"
        ? t.order.lines.readyTable
        : order.channel === "delivery"
          ? t.order.lines.readyDelivery
          : t.order.lines.ready
      : (t.order.lines as Record<string, string>)[s] ?? "";

  const waText = encodeURIComponent(ar ? `أهلاً جوسيبس، بخصوص طلب ${order.pickupCode}` : `Hi Gossips, about order ${order.pickupCode}`);
  const stamps = order.stamps ?? 0;

  async function share() {
    const data = { title: "GO&SIPS", text: ar ? "اشرب على مهلك في جوسيبس" : "Sipping slow at Gossips", url: shareUrl };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(shareUrl);
    } catch {
      /* user closed the share sheet */
    }
  }

  return (
    <div className="mx-auto max-w-lg px-5 pt-6 pb-16">
      <p className="micro text-center">{fmt(t.order.title, { code: "" }).trim()}</p>
      <div className="mt-4 flex flex-col items-center text-center" aria-live="polite">
        <Mascot mood={mood} className={`h-36 w-36 ${s === "preparing" ? "bob" : ""}`} />
        <h1 className="serif mt-2 text-4xl">{t.order.statuses[s]}</h1>
        {line && <p className="mt-1 text-ink-soft">{line}</p>}
      </div>

      {s === "ready" && order.channel !== "dine_in" ? (
        <div className="mt-6 rounded-3xl bg-blush px-6 py-8 text-center">
          <p className="micro text-ink">{t.order.code}</p>
          <p className="display num mt-2 text-6xl" dir="ltr">
            {order.pickupCode}
          </p>
        </div>
      ) : (
        <div className="mt-6 text-center">
          <p className="micro">{order.tableLabel ? fmt(t.menu.modes.dine_in, { table: order.tableLabel }) : t.order.code}</p>
          <p className="display num mt-1 text-4xl" dir="ltr">
            {order.pickupCode}
          </p>
          {order.quotedReadyAt && !["cancelled", "served", "picked_up", "delivered"].includes(s) && (
            <p className="num mt-2 text-sm text-ink-soft">{fmt(t.order.eta, { time: formatTime(order.quotedReadyAt, locale) })}</p>
          )}
        </div>
      )}

      <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="progress">
        {STEPS.map((step, i) => (
          <li key={step} className="text-center">
            <span className={`fast block h-1.5 rounded-full ${reached(i) ? "bg-ink" : "bg-line"}`} />
            <span className={`mt-2 block text-[11px] ${reached(i) ? "" : "text-ink-soft"}`}>{t.order.statuses[step]}</span>
          </li>
        ))}
      </ol>

      <section className="mt-10">
        <h2 className="micro mb-2">{t.order.items}</h2>
        <ul className="divide-y divide-line text-sm">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3 py-2">
              <span>
                <span className="num">{formatNumber(it.quantity, locale)}×</span> {ar ? it.nameAr : it.nameEn}
                {it.modifiers.length > 0 && <span className="block text-xs text-ink-soft">{it.modifiers.map((m) => (ar ? m.nameAr : m.nameEn)).join(" · ")}</span>}
              </span>
              <span className="num">{formatEGP(it.lineTotalPiasters, locale)}</span>
            </li>
          ))}
          <li className="flex justify-between py-2 font-semibold">
            <span>{t.checkout.total}</span>
            <span className="num">{formatEGP(order.totalPiasters, locale)}</span>
          </li>
        </ul>
      </section>

      {order.stamps !== null && (
        <section className="mt-8 rounded-2xl bg-sand/60 p-5">
          <h2 className="micro">{t.order.stamps}</h2>
          <div className="mt-3 flex gap-2" aria-label={fmt(t.loyalty.stamps, { n: stamps % loyaltyGoal, goal: loyaltyGoal })}>
            {Array.from({ length: loyaltyGoal }, (_, i) => (
              <span key={i} className={`size-8 rounded-full border ${i < stamps % loyaltyGoal ? "border-ink bg-blush" : "border-line"}`} />
            ))}
          </div>
          <p className="num mt-2 text-sm">{fmt(t.loyalty.stamps, { n: formatNumber(stamps % loyaltyGoal, locale), goal: formatNumber(loyaltyGoal, locale) })}</p>
        </section>
      )}

      <div className="mt-8 grid gap-3">
        {whatsapp && (
          <a href={`https://wa.me/${whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-full border border-ink px-6">
            {t.order.whatsapp}
          </a>
        )}
        <button onClick={share} className="flex min-h-12 items-center justify-center rounded-full border border-line px-6">
          {t.order.share}
        </button>
        <Link href={`/${locale}/menu`} className="flex min-h-12 items-center justify-center text-sm underline underline-offset-4">
          {t.order.newOrder}
        </Link>
      </div>
    </div>
  );
}
