import Link from "next/link";
import Image from "next/image";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { CupStill } from "./CupStill";
import type { SceneConfig } from "@/lib/db/schema";

/** The season's drinks: product shots with serif labels beside each cup, alternating sides. */
export function SeasonShowcase({
  locale,
  t,
  items,
  charmName,
  charmsLeft,
  scene,
}: {
  locale: Locale;
  t: Dict;
  items: MenuItem[];
  charmName: string;
  charmsLeft: number;
  scene: SceneConfig;
}) {
  const ar = locale === "ar";
  return (
    <div>
      {scene.lidCharm !== "none" && (
        <p className="num mb-10 text-ink-soft">
          {charmsLeft > 0 ? fmt(t.season.charmLeft, { charm: charmName, n: formatNumber(charmsLeft, locale) }) : fmt(t.season.charmGone, { charm: charmName })}
        </p>
      )}
      <ul className="space-y-14">
        {items.map((item, i) => (
          <li key={item.id} className={`flex items-end gap-5 ${i % 2 ? "flex-row-reverse text-end" : ""}`}>
            <div className="relative aspect-square w-[58%] shrink-0 overflow-hidden rounded-[2px] bg-sand">
              {item.photoUrl ? (
                <Image src={item.photoUrl} alt={ar ? item.nameAr : item.nameEn} fill sizes="(max-width: 640px) 58vw, 320px" className="object-cover" />
              ) : (
                <CupStill scene={scene} className="h-full w-full p-6" />
              )}
            </div>
            <div className="pb-2">
              <h3 className="serif text-4xl leading-[0.95] rtl:text-[1.75rem] rtl:leading-[1.2]">{ar ? item.nameAr : item.nameEn}</h3>
              <p className="num mt-2 text-sm text-ink-soft">{formatEGP(item.pricePiasters, locale)}</p>
              <Link href={`/${locale}/menu?mode=pickup#cat-seasonal`} className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                {t.season.order}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
