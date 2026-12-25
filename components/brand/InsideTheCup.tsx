import Image from "next/image";
import Link from "next/link";
import type { MenuItem } from "@/lib/data/menu";
import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { formatEGP } from "@/lib/money";
import { ArButton } from "./ArButton";

/** Where each layer sits in public/cup/exploded.webp, as a share of its height. */
const LAYER_Y = [0.115, 0.29, 0.405, 0.63];

/** The cup taken apart. On wide screens every name sits level with the layer it describes. */
export function InsideTheCup({ locale, t, item }: { locale: Locale; t: Dict; item: MenuItem | undefined }) {
  const ar = locale === "ar";
  return (
    <section className="bg-paper text-ink">
      <div className="mx-auto max-w-[86rem] px-5 py-20 lg:px-10 lg:py-28">
        <h2 className="title max-w-[14ch] text-4xl sm:text-5xl lg:text-6xl">{t.season.inside}</h2>
        <div className="mt-6 grid items-start gap-8 lg:mt-0 lg:grid-cols-[minmax(0,34rem)_1fr] lg:gap-0">
          <Image src="/cup/exploded.webp" alt="" width={1200} height={1560} sizes="(min-width: 1024px) 34rem, 90vw" className="mx-auto h-auto w-full max-w-sm lg:max-w-none" />
          <ol className="grid gap-6 sm:grid-cols-2 lg:relative lg:block lg:h-full">
            {t.season.layers.map((layer, i) => (
              <li key={layer.name} className="lg:absolute lg:inset-x-0 lg:flex lg:-translate-y-1/2 lg:items-center lg:gap-6" style={{ top: `${LAYER_Y[i] * 100}%` }}>
                <span aria-hidden className="-ms-24 hidden h-px w-44 shrink-0 bg-ink/35 lg:block xl:w-60" />
                <div>
                  <h3 className="text-xl font-bold lg:text-2xl">{layer.name}</h3>
                  <p className="mt-0.5 max-w-xs text-ink-soft">{layer.note}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        {item && (
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-5 border-t border-line pt-8">
            <p className="text-2xl font-bold">{ar ? item.nameAr : item.nameEn}</p>
            <p className="num text-2xl">{formatEGP(item.pricePiasters, locale)}</p>
            <div className="flex w-full flex-col gap-3 sm:ms-auto sm:w-auto sm:flex-row-reverse">
              <Link href={`/${locale}/menu?mode=pickup&item=${item.slug}`} className="btn btn-olive">
                {t.season.order}
              </Link>
              <ArButton label={t.hero.ar} className="btn btn-line" />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
