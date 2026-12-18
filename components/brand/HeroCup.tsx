"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SceneConfig } from "@/lib/db/schema";
import { Mascot } from "@/components/ui/Mascot";
import { CupStill } from "./CupStill";

const CupScene = dynamic(() => import("./CupScene"), { ssr: false, loading: () => null });

type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };

/** Decide on the client whether this device gets the 3D scene or the designed still. */
function canRun3D(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const n = navigator as Nav;
  if (n.connection?.saveData) return false;
  if (n.connection?.effectiveType && /(^|-)2g|3g/.test(n.connection.effectiveType)) return false;
  if ((n.hardwareConcurrency ?? 8) < 4) return false;
  if ((n.deviceMemory ?? 8) < 4) return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Hero with the 3-beat scroll story. The buttons and copy (children) are plain HTML and
 * work before any 3D loads; the scene is fetched after the page is idle.
 */
export function HeroCup({ scene, children }: { scene: SceneConfig; children: React.ReactNode }) {
  // want3d: this device gets the scroll story (decided once, right after hydration, so the page
  // height is settled before anyone scrolls). load: fetch the scene after idle. ready: first frames drawn.
  const [want3d, setWant3d] = useState(false);
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [beat3, setBeat3] = useState(false);
  const progress = useRef(0);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!canRun3D()) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- capability check needs the browser; runs once.
    setWant3d(true);
    const start = () => setLoad(true);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const go = () => (w.requestIdleCallback ? w.requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1200));
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }, []);

  useEffect(() => {
    if (!want3d) return;
    const onScroll = () => {
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = Math.max(1, r.height - window.innerHeight);
      progress.current = Math.min(1, Math.max(0, -r.top / total));
      setBeat3(progress.current > 0.62);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [want3d]);

  return (
    <section ref={section} className={want3d ? "relative h-[230svh]" : "relative"}>
      <div className={`${want3d ? "sticky top-0" : "relative"} flex min-h-[100svh] flex-col overflow-hidden`}>
        <div className="pointer-events-none absolute inset-x-0 top-[16%] bottom-[33%] flex items-center justify-center">
          {/* The drawn cup is on screen from the first paint; the 3D cup takes over once it has drawn. */}
          <div className={`cup-in absolute inset-0 flex items-center justify-center transition-opacity duration-[700ms] ${ready ? "opacity-0" : "opacity-100"}`}>
            <CupStill scene={scene} className="h-full max-h-[60svh] w-auto" />
          </div>
          {load && (
            <div className={`relative h-full w-full max-w-xl transition-opacity duration-[700ms] ${ready ? "opacity-100" : "opacity-0"}`}>
              <CupScene scene={scene} progress={progress} onReady={() => setReady(true)} />
              <div className={`absolute start-[58%] top-[2%] w-20 transition-all duration-[900ms] ease-[var(--ease-slow)] ${beat3 ? "translate-y-0 opacity-100" : "-translate-y-6 opacity-0"}`} aria-hidden>
                <Mascot mood="ready" className="h-20 w-20 text-ink" />
              </div>
            </div>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
