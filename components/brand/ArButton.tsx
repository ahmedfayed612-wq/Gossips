"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** iPhone and iPad open Quick Look, Android opens Scene Viewer. Anywhere else there is nothing to tap. */
function support(): "ios" | "android" | null {
  if (document.createElement("a").relList?.supports?.("ar")) return "ios";
  return /Android/i.test(navigator.userAgent) ? "android" : null;
}

/** Puts the cup on the visitor's own table, at its real size (9 cm across). */
export function ArButton({ label, className = "" }: { label: string; className?: string }) {
  const kind = useSyncExternalStore(noop, support, () => null);
  if (!kind) return null;
  if (kind === "ios") {
    return (
      <a rel="ar" href="/cup/gossips-cup.usdz" className={`relative ${className}`}>
        {/* Quick Look only starts when the link's first child is an image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon.svg" alt="" className="size-6 rounded-md" />
        {label}
      </a>
    );
  }
  const file = encodeURIComponent(`${location.origin}/cup/gossips-cup-ar.glb`);
  const back = encodeURIComponent(location.href);
  return (
    <a
      href={`intent://arvr.google.com/scene-viewer/1.0?file=${file}&mode=ar_preferred&title=GO%26SIPS#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=${back};end;`}
      className={className}
    >
      {label}
    </a>
  );
}
