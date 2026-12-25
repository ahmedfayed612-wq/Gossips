"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicOrder } from "@/lib/orders/engine";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber, formatTime } from "@/lib/money";
import { subscribeJson } from "@/lib/realtime";
import { CrossMark, Stitch, StitchText } from "@/components/ui/Stitch";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Wordmark } from "@/components/ui/Wordmark";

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
  const stepIndex = STEPS.indexOf(s as (typeof STEPS)[number]);
  const finished = ["served", "picked_up", "delivered"].includes(s);
  const stopped = ["cancelled", "refunded", "payment_failed", "payment_pending"].includes(s);
  // How far along the thread the deer has walked, 0 to 3.
  const at = finished || s === "out_for_delivery" ? 3 : Math.max(0, stepIndex);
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
    <div className="min-h-dvh bg-paper">
      <div className="bg-olive text-thread">
        <header className="mx-auto flex max-w-[60rem] items-center justify-between px-5 py-2 lg:py-3">
          <Link href={`/${locale}`} aria-label={t.nav.home} className="flex min-h-11 items-center">
            <Wordmark className="h-6 lg:h-8" />
          </Link>
          <LangSwitch locale={locale} label={t.nav.switchLang} />
        </header>

        <div className="mx-auto max-w-[60rem] px-5 pt-8 pb-14 lg:pt-14 lg:pb-20">
          <div aria-live="polite">
            <h1 className="title text-5xl lg:text-7xl">{t.order.statuses[s]}</h1>
            {line && <p className="mt-3 text-xl">{line}</p>}
          </div>

          <div className="mt-10">
            <p className="text-thread-soft">{order.tableLabel ? fmt(t.menu.modes.dine_in, { table: order.tableLabel }) : t.order.code}</p>
            <div dir="ltr" className={`mt-3 flex rtl:justify-end ${s === "ready" ? "text-deer" : "text-thread"}`}>
              <StitchText text={order.pickupCode} className="h-24 w-auto sm:h-32 lg:h-40" fallbackClassName="num text-7xl font-bold" />
            </div>
            {order.quotedReadyAt && !finished && !stopped && s !== "ready" && <p className="num mt-5 text-lg">{fmt(t.order.eta, { time: formatTime(order.quotedReadyAt, locale) })}</p>}
          </div>

          {!stopped && (
            <div className="mt-12">
              {/* The deer from the cup walks the thread, one stop per status. */}
              <div aria-hidden className="relative h-14 lg:h-16">
                <div className="absolute bottom-0 text-deer transition-[inset-inline-start] duration-1000 ease-[var(--ease-slow)]" style={{ insetInlineStart: `calc(${(at / 4) * 100}% + 12.5% - 2rem)` }}>
                  <Stitch art="deer" className="h-14 w-auto ltr:-scale-x-100 lg:h-16" />
                </div>
              </div>
              <div aria-hidden className="knit knit-edge knit-thread mt-1 h-3.5" />
              <ol className="mt-3 grid grid-cols-4 text-center text-sm sm:text-base">
                {STEPS.map((step, i) => (
                  <li key={step} aria-current={i === at || undefined} className={i === at ? "font-bold" : i < at ? "" : "text-thread-soft"}>
                    {t.order.statuses[step]}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-[60rem] gap-10 px-5 py-12 lg:grid-cols-2 lg:gap-16 lg:py-16">
        <section>
          <h2 className="text-xl font-bold">{t.order.items}</h2>
          <ul className="mt-3 divide-y divide-line">
            {order.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-4 py-3">
                <span>
                  <span className="num">{formatNumber(it.quantity, locale)}×</span> {ar ? it.nameAr : it.nameEn}
                  {it.modifiers.length > 0 && <span className="block text-sm text-ink-soft">{it.modifiers.map((m) => (ar ? m.nameAr : m.nameEn)).join(ar ? "، " : ", ")}</span>}
                </span>
                <span className="num">{formatEGP(it.lineTotalPiasters, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-4 border-t-2 border-ink pt-3 text-xl font-bold">
            <span>{t.checkout.total}</span>
            <span className="num">{formatEGP(order.totalPiasters, locale)}</span>
          </p>
        </section>

        <div>
          {order.stamps !== null && (
            <section className="rounded-3xl bg-rust-deep p-6 text-thread">
              <h2 className="text-xl font-bold">{t.order.stamps}</h2>
              <div aria-hidden className="mt-4 grid grid-cols-6 gap-3">
                {Array.from({ length: loyaltyGoal }, (_, i) => (
                  <CrossMark key={i} on={i < stamps % loyaltyGoal} className="w-full max-w-11" />
                ))}
              </div>
              <p className="num mt-4">{fmt(t.loyalty.stamps, { n: formatNumber(stamps % loyaltyGoal, locale), goal: formatNumber(loyaltyGoal, locale) })}</p>
            </section>
          )}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Link href={`/${locale}/menu`} className="btn btn-olive">
              {t.order.newOrder}
            </Link>
            <button onClick={share} className="btn btn-line">
              {t.order.share}
            </button>
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="btn btn-line sm:col-span-2">
                {t.order.whatsapp}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
