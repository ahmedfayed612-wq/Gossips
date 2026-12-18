import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Wordmark } from "@/components/ui/Wordmark";

export function SiteFooter({ locale, t, whatsapp, instagram, address }: { locale: Locale; t: Dict; whatsapp: string; instagram: string; address: string }) {
  return (
    <footer className="bg-ink px-5 pt-16 pb-[max(2rem,env(safe-area-inset-bottom))] text-cream">
      <div className="mx-auto max-w-2xl">
        <Wordmark className="h-10 w-auto text-cream" arabic />
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 underline-offset-4 hover:underline">
            {t.footer.instagram}
          </a>
          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="min-h-11 py-3 underline-offset-4 hover:underline">
              {t.footer.whatsapp}
            </a>
          )}
          <LangSwitch locale={locale} label={t.nav.switchLang} className="text-cream" />
        </div>
        <p className="mt-6 text-sm text-cream/80">{address}</p>
        <p className="micro mt-10 text-cream/70">GO FAST. / SIP SLOW. / {t.footer.rights}</p>
      </div>
    </footer>
  );
}
