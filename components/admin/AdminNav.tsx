"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminNav({ links }: { links: { key: string; href: string; label: string }[] }) {
  const path = usePathname();
  if (links.length <= 1) return null;
  return (
    <nav className="scrollbar-none flex gap-1 overflow-x-auto px-3 pb-2">
      {links.map((l) => {
        const active = l.key === "board" ? path === l.href : path?.startsWith(l.href);
        return (
          <Link key={l.key} href={l.href} className={`min-h-11 shrink-0 rounded-full px-4 py-2.5 text-sm ${active ? "bg-ink text-paper" : "text-ink"}`}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
