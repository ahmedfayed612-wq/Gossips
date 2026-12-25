"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardOrder } from "@/lib/data/board";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber, formatTime } from "@/lib/money";
import { subscribeJson } from "@/lib/realtime";
import { PageHead } from "./PageHead";

type BoardData = { orders: BoardOrder[]; pickupPausedUntil: string | null; lateThresholdMinutes: number; readyInMinutes: number };

/** A loud, clear chime made with WebAudio (no asset). Browsers need one tap first. */
function useChime() {
  const ctx = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(false);
  const enable = useCallback(() => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx.current = ctx.current ?? new AC();
    void ctx.current.resume();
    setEnabled(true);
  }, []);
  const play = useCallback(() => {
    const c = ctx.current;
    if (!c || c.state !== "running") return;
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = [880, 1175, 1568][i];
      g.gain.setValueAtTime(0.0001, c.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.9, c.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + 0.35);
      o.connect(g).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + 0.4);
    });
  }, []);
  return { enabled, enable, play };
}

export function Board({
  locale,
  t,
  initial,
  can,
}: {
  locale: Locale;
  t: Dict;
  initial: BoardData;
  can: { cancel: boolean; paid: boolean; pause: boolean };
}) {
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(() => Date.now());
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const seen = useRef(new Set(initial.orders.map((o) => o.id)));
  const chime = useChime();

  const onData = useCallback(
    (d: BoardData) => {
      const fresh = d.orders.filter((o) => !seen.current.has(o.id));
      fresh.forEach((o) => seen.current.add(o.id));
      if (fresh.length) {
        chime.play();
        setFlashIds(new Set(fresh.map((o) => o.id)));
        setTimeout(() => setFlashIds(new Set()), 3000);
      }
      setData(d);
    },
    [chime],
  );

  useEffect(() => subscribeJson<BoardData>("/api/admin/board", onData, { intervalMs: 3000 }), [onData]);
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(i);
  }, []);

  async function act(order: BoardOrder, action: "advance" | "cancel" | "paid") {
    if (busy.has(order.id)) return;
    if (action === "cancel" && !window.confirm(t.admin.board.confirmCancel)) return;
    setBusy((b) => new Set(b).add(order.id));
    try {
      await fetch(`/api/admin/orders/${order.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(action === "advance" ? { action, from: order.status } : { action }),
      });
      const res = await fetch("/api/admin/board", { cache: "no-store" });
      if (res.ok) onData(await res.json());
    } finally {
      setBusy((b) => {
        const n = new Set(b);
        n.delete(order.id);
        return n;
      });
    }
  }

  async function pause(minutes: 0 | 10 | 20 | 30) {
    await fetch("/api/admin/pickup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ minutes }) });
    const res = await fetch("/api/admin/board", { cache: "no-store" });
    if (res.ok) onData(await res.json());
  }

  const cols = [
    { key: "new", label: t.admin.board.new, statuses: ["placed"] },
    { key: "prep", label: t.admin.board.preparing, statuses: ["accepted", "preparing"] },
    { key: "ready", label: t.admin.board.ready, statuses: ["ready", "out_for_delivery"] },
  ] as const;

  const minutes = (o: BoardOrder) => Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60_000));
  const isLate = (o: BoardOrder) => minutes(o) >= data.lateThresholdMinutes && o.status !== "ready" && o.status !== "out_for_delivery";

  return (
    <div>
      <PageHead title={t.admin.board.title}>
        <p className="num text-ink-soft">{fmt(t.admin.board.quote, { min: formatNumber(data.readyInMinutes, locale) })}</p>
        <button onClick={chime.enable} aria-pressed={chime.enabled} className={`btn btn-sm ${chime.enabled ? "btn-line" : "bg-deer text-ink"}`}>
          {chime.enabled ? t.admin.board.soundOn : t.admin.board.enableSound}
        </button>
        {can.pause &&
          (data.pickupPausedUntil ? (
            <div className="flex items-center gap-3 rounded-xl bg-rust ps-4 text-paper">
              <span className="num font-semibold">{fmt(t.admin.board.pausedUntil, { time: formatTime(data.pickupPausedUntil, locale) })}</span>
              <button onClick={() => pause(0)} className="btn btn-sm btn-thread rounded-s-none">
                {t.admin.board.resume}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2" role="group" aria-label={t.admin.board.pause}>
              <span>{t.admin.board.pause}</span>
              {([10, 20, 30] as const).map((m) => (
                <button key={m} onClick={() => pause(m)} className="num btn btn-sm btn-line !px-3 whitespace-nowrap">
                  {fmt(t.admin.board.minutes, { n: formatNumber(m, locale) })}
                </button>
              ))}
            </div>
          ))}
      </PageHead>

      {data.orders.length === 0 && <p className="mb-5 text-lg">{t.admin.board.empty}</p>}
      <div className="grid items-start gap-4 md:grid-cols-3 xl:gap-6">
        {cols.map((col) => {
          // Oldest first: the next one to make is always on top.
          const list = data.orders.filter((o) => (col.statuses as readonly string[]).includes(o.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return (
            <section key={col.key} aria-label={col.label} className="rounded-3xl bg-paper-deep p-3 md:min-h-[60dvh]">
              <h2 className="flex items-center justify-between px-2 pt-1 pb-3 text-lg font-bold">
                {col.label}
                <span className="num grid h-8 min-w-8 place-items-center rounded-lg bg-olive px-2 text-base text-thread">{formatNumber(list.length, locale)}</span>
              </h2>
              {list.length === 0 && <p className="px-2 pb-3 text-ink-soft">{t.admin.board.none[col.key]}</p>}
              <ul className="space-y-3">
                {list.map((o) => (
                  <Ticket key={o.id} order={o} locale={locale} t={t} minutes={minutes(o)} late={isLate(o)} fresh={flashIds.has(o.id)} busy={busy.has(o.id)} can={can} onAct={act} />
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Ticket({
  order: o,
  locale,
  t,
  minutes,
  late,
  fresh,
  busy,
  can,
  onAct,
}: {
  order: BoardOrder;
  locale: Locale;
  t: Dict;
  minutes: number;
  late: boolean;
  fresh: boolean;
  busy: boolean;
  can: { cancel: boolean; paid: boolean };
  onAct: (o: BoardOrder, action: "advance" | "cancel" | "paid") => void;
}) {
  const ar = locale === "ar";
  const sep = ar ? "، " : ", ";
  const next = o.status === "placed" ? t.admin.board.accept : o.status === "accepted" ? t.admin.board.start : o.status === "preparing" ? t.admin.board.markReady : t.admin.board.complete;
  const where =
    o.channel === "dine_in"
      ? `${t.admin.board.table}${sep}${o.code}`
      : o.channel === "pickup"
        ? t.menu.modes.pickup
        : `${t.menu.modes.delivery}${o.zone ? `${sep}${ar ? o.zone.nameAr : o.zone.nameEn}` : ""}`;
  // The strip says how urgent it is from across the bar: orange is new, rust is late.
  const strip = late ? "bg-rust text-paper" : o.status === "placed" ? "bg-deer text-ink" : "bg-olive text-thread";
  return (
    <li className={`overflow-hidden rounded-2xl bg-paper ${fresh ? "flash" : ""}`}>
      <div className={`flex items-center justify-between gap-3 px-4 py-2.5 ${strip}`}>
        <p className="num text-3xl font-bold whitespace-nowrap" dir="ltr">
          {o.table ?? o.code}
        </p>
        <p className="num text-end text-lg font-semibold whitespace-nowrap">
          {minutes < 120 ? fmt(t.admin.board.minutes, { n: formatNumber(minutes, locale) }) : fmt(t.admin.board.hours, { n: formatNumber(Math.floor(minutes / 60), locale) })}
          {late && <span className="block text-sm">{t.admin.board.late}</span>}
        </p>
      </div>
      <div className="p-4">
        <p>
          <span className="font-semibold">{o.customerName}</span>
          <span className="block text-ink-soft">{where}</span>
        </p>
        <ul className="mt-3 space-y-2.5 border-t border-line pt-3">
          {o.items.map((it, i) => (
            <li key={i} className="flex gap-2.5 text-lg leading-snug">
              <span className="num font-bold">{formatNumber(it.quantity, locale)}×</span>
              <span>
                <span className="font-semibold">{ar ? it.nameAr : it.nameEn}</span>
                {it.modifiers.length > 0 && <span className="block text-base text-ink-soft">{it.modifiers.map((m) => (ar ? m.nameAr : m.nameEn)).join(sep)}</span>}
                {it.notes && <span className="block text-base font-medium text-rust">“{it.notes}”</span>}
              </span>
            </li>
          ))}
        </ul>
        {o.notes && <p className="mt-3 rounded-xl bg-paper-deep p-3 font-medium">{o.notes}</p>}
        {o.address && (
          <p className="mt-3">
            {[o.address.line, o.address.landmark].filter(Boolean).join(sep)}
            {o.customerPhone && (
              <a href={`tel:${o.customerPhone}`} dir="ltr" className="num link block min-h-11 py-2 rtl:text-right">
                {o.customerPhone}
              </a>
            )}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
          <span className="num text-lg font-semibold">{formatEGP(o.totalPiasters, locale)}</span>
          <span className={o.paymentStatus === "paid" ? "text-ink-soft" : "font-semibold text-rust"}>{o.paymentStatus === "paid" ? t.admin.board.paid : t.admin.board.unpaid}</span>
        </div>
        <button disabled={busy} onClick={() => onAct(o, "advance")} className="btn btn-olive mt-3 w-full !min-h-14 text-lg">
          {next}
        </button>
        {((can.paid && o.paymentMethod === "cash" && o.paymentStatus === "unpaid") || (can.cancel && ["placed", "accepted", "preparing"].includes(o.status))) && (
          <div className="mt-2 flex gap-2">
            {can.paid && o.paymentMethod === "cash" && o.paymentStatus === "unpaid" && (
              <button disabled={busy} onClick={() => onAct(o, "paid")} className="btn btn-sm btn-line flex-1">
                {t.admin.board.markPaid}
              </button>
            )}
            {can.cancel && ["placed", "accepted", "preparing"].includes(o.status) && (
              <button disabled={busy} onClick={() => onAct(o, "cancel")} className="btn btn-sm flex-1 text-rust hover:bg-paper-deep">
                {t.admin.board.cancel}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
