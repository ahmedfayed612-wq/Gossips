import Image from "next/image";
import type { Locale } from "@/lib/i18n/config";

type PhotoItem = { photoUrl: string | null; nameAr: string; nameEn: string; isDrink: boolean; isSeasonal?: boolean };

const BLUR =
  "data:image/svg+xml;base64," +
  (typeof btoa === "function"
    ? btoa('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#DED0B1"/></svg>')
    : Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#DED0B1"/></svg>').toString("base64"));

/**
 * Product photo, or a designed typographic placeholder when no photo exists yet.
 * TODO(gossips): official product photography (scripts/replace-photos.ts swaps them in).
 */
export function ItemPhoto({ item, locale, className = "", sizes = "120px", priority = false }: { item: PhotoItem; locale: Locale; className?: string; sizes?: string; priority?: boolean }) {
  const name = locale === "ar" ? item.nameAr : item.nameEn;
  if (item.photoUrl) {
    return (
      <div className={`relative overflow-hidden bg-sand ${className}`}>
        <Image src={item.photoUrl} alt={name} fill sizes={sizes} className="object-cover" placeholder="blur" blurDataURL={BLUR} priority={priority} />
      </div>
    );
  }
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${item.isDrink ? "bg-sage/45" : "bg-sand/70"} ${className}`} aria-hidden>
      <svg viewBox="0 0 40 48" className="h-1/2 text-ink/45" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        {item.isDrink ? (
          <>
            <path d="M8 14 h24 l-3 30 h-18 z" />
            <path d="M6 14 h28" />
            <path d="M22 14 l5 -12" />
            <path d="M10.5 28 h19" opacity=".6" />
          </>
        ) : (
          <path d="M4 34 Q10 14 20 14 Q30 14 36 34 Q28 30 20 31 Q12 30 4 34 Z M12 20 L16 31 M20 14 V31 M28 20 L24 31" />
        )}
      </svg>
    </div>
  );
}
