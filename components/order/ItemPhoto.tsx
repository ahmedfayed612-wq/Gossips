import Image from "next/image";
import type { Locale } from "@/lib/i18n/config";
import { DrinkCup } from "./DrinkCup";

type PhotoItem = { slug?: string; photoUrl: string | null; nameAr: string; nameEn: string; isDrink: boolean; isSeasonal?: boolean };

const BLUR =
  "data:image/svg+xml;base64," +
  (typeof btoa === "function"
    ? btoa('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#DED0B1"/></svg>')
    : Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#DED0B1"/></svg>').toString("base64"));

/**
 * Product photo, or a drawing of the item (DrinkCup) when no photo exists yet.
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
    <div className={`relative flex items-center justify-center overflow-hidden ${item.isDrink ? "bg-cream/70" : "bg-sand/55"} ${className}`} aria-hidden>
      <DrinkCup item={item} className="h-[86%] w-auto" />
    </div>
  );
}
