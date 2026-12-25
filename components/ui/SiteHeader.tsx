import Link from "next/link";
import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { LangSwitch } from "./LangSwitch";
import { Wordmark } from "./Wordmark";

/** Top bar for the brand pages. Sits on olive; the ordering pages have their own. */
export function SiteHeader({ locale, t }: { locale: Locale; t: Dict }) {
  const link = "hidden min-h-11 items-center px-3 text-[0.9375rem] hover:underline hover:underline-offset-8 md:inline-flex";
  return (
    <header className="relative z-20 mx-auto flex max-w-[86rem] items-center gap-2 px-5 py-3 lg:px-10 lg:py-5">
      <Link href={`/${locale}`} aria-label={t.nav.home} className="me-auto flex min-h-11 items-center">
        <Wordmark className="h-7 lg:h-9" />
      </Link>
      <nav className="flex items-center" aria-label="Gossips">
        <Link href={`/${locale}/menu`} className={link}>
          {t.nav.menu}
        </Link>
        <a href={`/${locale}#sips`} className={link}>
          {t.nav.loyalty}
        </a>
        <a href={`/${locale}#find`} className={link}>
          {t.nav.find}
        </a>
        <LangSwitch locale={locale} label={t.nav.switchLang} className="px-3" />
        <Link href={`/${locale}/menu?mode=pickup`} className="btn btn-sm btn-thread ms-2">
          {t.nav.order}
        </Link>
      </nav>
    </header>
  );
}
