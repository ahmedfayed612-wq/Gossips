"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CupHandle } from "./cup-scene";

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };

/** Weak devices, data savers and 2G connections keep the still photo of the same cup. */
function canRun3D(): boolean {
  const n = navigator as Nav;
  if (n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? "")) return false;
  if ((n.hardwareConcurrency ?? 8) < 4 || (n.deviceMemory ?? 8) < 4) return false;
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** Matches the still: the logo faces the visitor. */
const START = 0.35;
const TURN = Math.PI * 2;
const TOUR_SPEED = 0.36; // radians per second: one full turn on arrival, about 18 seconds

/**
 * The cup and its unrolled sleeve. The knitted band is the cup's own print laid flat, sized so
 * one full turn of the cup equals one repeat of the band, and it slides as the cup turns.
 */
export function CupStage({ alt, turnLabel }: { alt: string; turnLabel: string }) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = root.current;
    const target = host.current;
    const strip = band.current;
    if (!el || !target || !strip || !canRun3D()) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cup: CupHandle | null = null;
    let gone = false;
    let frame = 0;
    let last = 0;
    let angle = START;
    let velocity = 0;
    let dragging = false;
    let visible = true;
    let lastX = 0;
    let touring = !calm;
    let touched = 0;

    const apply = () => {
      cup?.setAngle(angle);
      // The strip image is 2560 x 520, drawn at the band's height.
      const repeat = strip.clientHeight * (2560 / 520);
      strip.style.setProperty("--knit-x", String((((angle - START) / TURN) * repeat) % repeat));
    };
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      const front = START + Math.round((angle - START) / TURN) * TURN;
      if (!dragging) {
        // One tour on arrival, then it only moves when touched. A flick coasts, and the cup
        // always settles with the logo facing the visitor.
        let rest = 0;
        if (touring) {
          rest = TOUR_SPEED;
          if (angle > START + TURN - 0.2) touring = false;
        } else if (now - touched > 2500) {
          rest = Math.max(-0.9, Math.min(0.9, (front - angle) * 1.6));
        }
        velocity += (rest - velocity) * Math.min(1, dt * 2.6);
        angle += velocity * dt;
      }
      apply();
      const settled = Math.abs(velocity) < 0.003 && Math.abs(front - angle) < 0.004;
      if (visible && !document.hidden && (dragging || touring || !settled)) wake();
    };
    const wake = () => {
      if (!frame && cup) frame = requestAnimationFrame(tick);
    };

    const down = (e: PointerEvent) => {
      dragging = true;
      touring = false;
      lastX = e.clientX;
      velocity = 0;
      el.setPointerCapture(e.pointerId);
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const step = ((e.clientX - lastX) / el.clientWidth) * 4.4;
      lastX = e.clientX;
      angle += step;
      velocity = Math.max(-6, Math.min(6, step * 45));
      wake();
    };
    const up = () => {
      dragging = false;
      touched = performance.now();
      wake();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      velocity = e.key === "ArrowRight" ? 2.4 : -2.4;
      touring = false;
      last = touched = performance.now();
      wake();
    };
    const onVisible = () => {
      last = performance.now();
      wake();
    };

    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) onVisible();
    });
    const sized = new ResizeObserver(() => {
      cup?.resize();
      apply();
    });

    const start = async () => {
      try {
        const { mountCup } = await import("./cup-scene");
        const handle = await mountCup(target, START);
        if (gone) return handle.dispose();
        cup = handle;
        setReady(true);
        seen.observe(el);
        sized.observe(el);
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("keydown", key);
        document.addEventListener("visibilitychange", onVisible);
        last = performance.now();
        wake();
      } catch {
        /* the still photo stays */
      }
    };
    // Order buttons first: the cup waits until the page is idle.
    const hasIdle = typeof window.requestIdleCallback === "function"; // Safari has no idle callback
    const idle = hasIdle ? window.requestIdleCallback(() => void start(), { timeout: 2000 }) : Number(setTimeout(() => void start(), 600));

    return () => {
      gone = true;
      if (hasIdle) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", onVisible);
      cup?.dispose();
    };
  }, []);

  return (
    <div className="relative">
      <div ref={band} aria-hidden className="knit knit-deer absolute inset-x-[-100vw] top-[25%] h-[29%] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.55)]" />
      <div
        ref={root}
        tabIndex={ready ? 0 : -1}
        role="img"
        aria-label={ready ? `${alt}. ${turnLabel}` : alt}
        className={`relative aspect-[14/15] touch-pan-y select-none rounded-3xl ${ready ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        {/* contact shadow: separates the cup from its own unrolled sleeve */}
        <div aria-hidden className="absolute inset-y-[18%] start-[4%] w-[82%] bg-[radial-gradient(closest-side,rgb(20_14_4/0.62),transparent)] rtl:start-auto rtl:left-[4%]" />
        <Image src="/cup/hero.webp" alt="" width={1400} height={1500} priority sizes="(min-width: 1024px) 46vw, 100vw" draggable={false} className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} />
        <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${ready ? "" : "opacity-0"}`} />
      </div>
    </div>
  );
}
