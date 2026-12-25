"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** A column in the rail on wide screens, a scrolling row on tablets and phones. */
export function AdminNav({ links, label }: { links: { key: string; href: string; label: string }[]; label: string }) {
  const path = usePathname();
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    row.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  if (links.length <= 1) return null;
  return (
    <nav ref={row} aria-label={label} className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2 lg:flex-col lg:overflow-visible lg:px-3 lg:pb-0">
      {links.map((l) => {
        const active = l.key === "board" ? path === l.href : path?.startsWith(l.href);
        return (
          <Link
            key={l.key}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`fast flex min-h-12 shrink-0 items-center gap-3 rounded-xl px-4 ${active ? "bg-thread font-semibold text-ink" : "text-thread hover:bg-olive"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
