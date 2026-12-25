import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Wordmark } from "@/components/ui/Wordmark";

export function SiteFooter({ locale, t, whatsapp, instagram, address }: { locale: Locale; t: Dict; whatsapp: string; instagram: string; address: string }) {
  const link = "inline-flex min-h-11 items-center hover:underline hover:underline-offset-4";
  return (
    <footer className="bg-olive-deep text-thread">
      <div aria-hidden className="knit knit-snow h-32 sm:h-44" />
      <div className="mx-auto max-w-[86rem] px-5 pt-14 pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:px-10">
        <Wordmark className="w-full max-w-lg" />
        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-1">
          <p className="me-auto py-2 text-thread-soft">{address}</p>
          <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer" className={link}>
            {t.footer.instagram}
          </a>
          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className={link}>
              {t.footer.whatsapp}
            </a>
          )}
          <LangSwitch locale={locale} label={t.nav.switchLang} />
        </div>
      </div>
    </footer>
  );
}
