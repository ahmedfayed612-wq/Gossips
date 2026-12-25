import Image from "next/image";
import type { Locale } from "@/lib/i18n/config";

type PhotoItem = { photoUrl: string | null; nameAr: string; nameEn: string };

/**
 * A real photo of the item, or nothing. Items without one are shown as text: a menu board reads
 * better than a row of placeholder pictures. Current photos are stock: see docs/PHOTO_CREDITS.md.
 * TODO(gossips): official product photography (scripts/replace-photos.ts swaps it in).
 */
export function ItemPhoto({ item, locale, className = "", sizes = "120px", priority = false }: { item: PhotoItem; locale: Locale; className?: string; sizes?: string; priority?: boolean }) {
  if (!item.photoUrl) return null;
  return (
    <div className={`relative overflow-hidden bg-olive ${className}`}>
      <Image src={item.photoUrl} alt={locale === "ar" ? item.nameAr : item.nameEn} fill sizes={sizes} className="object-cover" priority={priority} />
    </div>
  );
}
