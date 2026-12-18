"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BoardOrder } from "@/lib/data/board";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatTime } from "@/lib/money";
import { subscribeJson } from "@/lib/realtime";
import { Mascot } from "@/components/ui/Mascot";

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
  const ar = locale === "ar";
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

  const nextLabel = (s: string) =>
    s === "placed" ? t.admin.board.accept : s === "accepted" ? t.admin.board.start : s === "preparing" ? t.admin.board.markReady : t.admin.board.complete;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          onClick={chime.enable}
          className={`min-h-12 rounded-full px-5 text-sm font-semibold ${chime.enabled ? "border border-line" : "bg-blush text-ink"}`}
        >
          {chime.enabled ? t.admin.board.soundOn : t.admin.board.enableSound}
        </button>
        <span className="num text-sm text-ink-soft">{fmt(t.admin.board.open, { n: data.orders.length })}</span>
        {can.pause && (
          <div className="ms-auto flex flex-wrap items-center gap-2">
            {data.pickupPausedUntil ? (
              <>
                <span className="num text-sm font-semibold">{fmt(t.admin.board.pausedUntil, { time: formatTime(data.pickupPausedUntil, locale) })}</span>
                <button onClick={() => pause(0)} className="min-h-12 rounded-full bg-ink px-5 text-sm text-paper">
                  {t.admin.board.resume}
                </button>
              </>
            ) : (
              <>
                <span className="text-sm">{t.admin.board.pause}:</span>
                {([10, 20, 30] as const).map((m) => (
                  <button key={m} onClick={() => pause(m)} className="num min-h-12 rounded-full border border-ink px-4 text-sm">
                    {fmt(t.admin.board.minutes, { n: m })}
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {data.orders.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-ink-soft">
          <Mascot className="h-32 w-32 text-ink" />
          <p className="mt-4">{t.admin.board.empty}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {cols.map((col) => {
            const list = data.orders.filter((o) => (col.statuses as readonly string[]).includes(o.status));
            return (
              <section key={col.key} aria-label={col.label}>
                <h2 className="micro mb-2 flex justify-between">
                  <span>{col.label}</span>
                  <span className="num">{list.length}</span>
                </h2>
                <ul className="space-y-3">
                  {list.map((o) => {
                    const mins = Math.floor((now - new Date(o.createdAt).getTime()) / 60_000);
                    const late = mins >= data.lateThresholdMinutes && o.status !== "ready";
                    return (
                      <li key={o.id} className={`rounded-2xl border bg-white/70 p-4 ${late ? "border-2 border-ink" : "border-line"} ${flashIds.has(o.id) ? "flash" : ""}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="display num text-3xl" dir="ltr">
                              {o.table ?? o.code}
                            </p>
                            <p className="text-sm text-ink-soft">
                              {o.channel === "dine_in" ? `${o.code} · ${ar ? "ترابيزة" : "Table"}` : o.channel === "pickup" ? (ar ? "استلام" : "Pickup") : `${ar ? "توصيل" : "Delivery"}${o.zone ? ` · ${ar ? o.zone.nameAr : o.zone.nameEn}` : ""}`}
                              {" · "}
                              {o.customerName}
                            </p>
                          </div>
                          <div className="text-end">
                            <p className={`num text-lg font-semibold ${late ? "underline decoration-2" : ""}`}>{fmt(t.admin.board.minutes, { n: mins })}</p>
                            {late && <p className="micro text-ink">{t.admin.board.late}</p>}
                          </div>
                        </div>
                        <ul className="mt-3 space-y-1.5">
                          {o.items.map((it, i) => (
                            <li key={i} className="text-lg leading-snug">
                              <span className="num font-semibold">{it.quantity}×</span> {ar ? it.nameAr : it.nameEn}
                              {it.modifiers.length > 0 && <span className="block text-base text-ink-soft">{it.modifiers.map((m) => (ar ? m.nameAr : m.nameEn)).join(" · ")}</span>}
                              {it.notes && <span className="block text-base">“{it.notes}”</span>}
                            </li>
                          ))}
                        </ul>
                        {o.notes && <p className="mt-2 rounded-lg bg-sand/60 p-2 text-sm">{o.notes}</p>}
                        {o.address && (
                          <p className="mt-2 text-sm">
                            {o.address.line}
                            {o.address.landmark ? ` · ${o.address.landmark}` : ""} {o.customerPhone && <span dir="ltr">· {o.customerPhone}</span>}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="num">{formatEGP(o.totalPiasters, locale)}</span>
                          <span className={o.paymentStatus === "paid" ? "" : "font-semibold"}>{o.paymentStatus === "paid" ? t.admin.board.paid : t.admin.board.unpaid}</span>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button
                            disabled={busy.has(o.id)}
                            onClick={() => act(o, "advance")}
                            className="min-h-14 flex-1 rounded-xl bg-ink text-lg font-semibold text-paper active:scale-[0.99] disabled:opacity-50"
                          >
                            {nextLabel(o.status)}
                          </button>
                          {can.paid && o.paymentMethod === "cash" && o.paymentStatus === "unpaid" && (
                            <button disabled={busy.has(o.id)} onClick={() => act(o, "paid")} className="min-h-14 rounded-xl border border-ink px-3 text-sm">
                              {t.admin.board.markPaid}
                            </button>
                          )}
                          {can.cancel && ["placed", "accepted", "preparing"].includes(o.status) && (
                            <button disabled={busy.has(o.id)} onClick={() => act(o, "cancel")} className="min-h-14 rounded-xl px-3 text-sm underline underline-offset-4">
                              {t.admin.board.cancel}
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
