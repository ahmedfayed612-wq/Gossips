"use client";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";

export function LangSwitch({ locale, label, className = "" }: { locale: Locale; label: string; className?: string }) {
  const pathname = usePathname() ?? `/${locale}`;
  const other = locale === "ar" ? "en" : "ar";
  const href = pathname.replace(/^\/(ar|en)(?=\/|$)/, `/${other}`);
  return (
    <a
      href={href}
      onClick={() => {
        document.cookie = `gs_locale=${other}; path=/; max-age=31536000; samesite=lax`;
      }}
      className={`inline-flex min-h-11 items-center px-2 text-sm underline-offset-4 hover:underline ${className}`}
      lang={other}
    >
      {label}
    </a>
  );
}
