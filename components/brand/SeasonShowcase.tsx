import Link from "next/link";
import Image from "next/image";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";
import { CupStill } from "./CupStill";
import { Reveal } from "./Reveal";
import type { SceneConfig } from "@/lib/db/schema";

/** "This season": editorial product shots with serif labels next to each cup. */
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
        <p className="num mb-8 border-s-2 border-season ps-3 text-sm">
          {charmsLeft > 0 ? fmt(t.season.charmLeft, { charm: charmName, n: formatNumber(charmsLeft, locale) }) : fmt(t.season.charmGone, { charm: charmName })}
        </p>
      )}
      <ul className="space-y-14">
        {items.map((item, i) => (
          <Reveal as="li" key={item.id} className={`flex items-end gap-5 ${i % 2 ? "flex-row-reverse text-end" : ""}`}>
            <div className="relative aspect-[4/5] w-[58%] shrink-0 overflow-hidden rounded-[2px] bg-sand">
              {item.photoUrl ? (
                <Image src={item.photoUrl} alt={ar ? item.nameAr : item.nameEn} fill sizes="(max-width: 640px) 58vw, 320px" className="object-cover" />
              ) : (
                <CupStill scene={scene} className="h-full w-full p-6" />
              )}
            </div>
            <div className="pb-2">
              <h3 className="serif text-4xl leading-[0.95]">{ar ? item.nameAr : item.nameEn}</h3>
              <p className="num mt-2 text-sm text-ink-soft">{formatEGP(item.pricePiasters, locale)}</p>
              <Link href={`/${locale}/menu?mode=pickup#cat-seasonal`} className="mt-3 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                {t.season.order}
              </Link>
            </div>
          </Reveal>
        ))}
      </ul>
    </div>
  );
}
