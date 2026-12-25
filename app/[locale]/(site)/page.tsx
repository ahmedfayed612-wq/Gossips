import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CupStage } from "@/components/brand/CupStage";
import { InsideTheCup } from "@/components/brand/InsideTheCup";
import { LoyaltyCheck } from "@/components/brand/LoyaltyCheck";
import { PairButton } from "@/components/brand/PairButton";
import { PollCard } from "@/components/brand/PollCard";
import { SiteFooter } from "@/components/brand/SiteFooter";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { PageView } from "@/components/ui/PageView";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { StitchText } from "@/components/ui/Stitch";
import { getCatalog, getCurrentSeason, getDeliveryZones, getPollResults, getQueueState } from "@/lib/data/menu";
import { stitchText } from "@/lib/brand/stitch";
import { LOYALTY_GOAL } from "@/lib/orders/engine";
import { fmt, getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

const CUP_ITEM = "christmas-hot-chocolate";
const FEATURED_PAIRS = ["ice-latte", "ice-gossips-coffee", "midnight-matcha", "ice-pistachio-latte"];

/** Headline line length in stitches, so the stitch size can fill the column exactly. */
const lineWidth = (text: string) => (stitchText(text)?.width ?? 60) + 0.6;

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const ar = locale === "ar";
  const [{ items }, queue, current] = await Promise.all([getCatalog(), getQueueState(), getCurrentSeason()]);
  const b = queue.branch;
  const [zones, poll] = await Promise.all([getDeliveryZones(b.id), current?.poll ? getPollResults(current.poll.id) : null]);
  const bySlug = new Map([...items.values()].map((i) => [i.slug, i]));
  const pairs = FEATURED_PAIRS.map((slug) => bySlug.get(slug))
    .filter((i) => !!i?.pairing && !i.soldOut)
    .map((drink) => ({ drink: drink!, pastry: items.get(drink!.pairing!.suggestedItemId) }))
    .filter((p) => p.pastry && !p.pastry.soldOut);
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Africa/Cairo" }).format(new Date()).toLowerCase();
  const hours = b.hours[weekday];
  const cheapest = Math.min(...zones.map((z) => z.feePiasters));

  return (
    <>
      <PageView />
      <div className="overflow-hidden bg-olive text-thread">
        <DemoBanner text={t.demo} />
        <SiteHeader locale={locale} t={t} />

        {/* Their poster, made of yarn: the line across the top, the cup below it, its sleeve unrolled. */}
        <section className="hero" style={{ "--w1": lineWidth(t.hero.line1), "--w2": lineWidth(t.hero.line2) } as React.CSSProperties}>
          <h1 className="hero-title" dir={ar ? "rtl" : "ltr"}>
            <StitchText text={t.hero.line1} unit className="sew block" fallbackClassName="title block text-6xl" />
            <StitchText text={t.hero.line2} unit className="sew block [animation-delay:500ms]" fallbackClassName="title block text-6xl" />
          </h1>
          <div className="hero-cup">
            <CupStage alt={t.hero.cupAlt} turnLabel={t.hero.turn} />
          </div>
          <div className="hero-act flex flex-col">
            {/* On phones the buttons come first, so ordering never needs a scroll. */}
            <p className="order-1 mt-6 max-w-[46ch] text-lg leading-relaxed lg:order-none lg:mt-0">{t.hero.intro}</p>
            <div className="flex flex-wrap gap-3 lg:mt-6">
              <Link href={`/${locale}/menu?mode=pickup`} className="btn btn-thread flex-1 !px-3 whitespace-nowrap sm:flex-none sm:!px-6">
                {t.hero.skip}
              </Link>
              {b.deliveryEnabled && (
                <Link href={`/${locale}/menu?mode=delivery`} className="btn btn-line flex-1 !px-3 whitespace-nowrap sm:flex-none sm:!px-6">
                  {t.hero.delivery}
                </Link>
              )}
            </div>
            <p className="num mt-4 text-thread-soft">{queue.pickupPaused ? t.hero.paused : fmt(t.hero.readyIn, { min: formatNumber(queue.readyInMinutes, locale) })}</p>
          </div>
        </section>
      </div>

      <InsideTheCup locale={locale} t={t} item={bySlug.get(CUP_ITEM)} />

      <section className="bg-olive text-thread">
        <div aria-hidden className="knit knit-edge h-14 sm:h-20" />
        <div className="mx-auto max-w-[86rem] px-5 py-20 lg:px-10 lg:py-28">
          <h2 className="title max-w-[14ch] text-4xl sm:text-5xl lg:text-6xl">{t.ways.title}</h2>
          <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            <li className="flex flex-col items-start">
              <h3 className="text-2xl font-bold">{t.ways.pickup.name}</h3>
              <p className="mt-2 max-w-xs text-thread-soft">{t.ways.pickup.note}</p>
              <Link href={`/${locale}/menu?mode=pickup`} className="btn btn-sm btn-thread mt-5">
                {t.hero.skip}
              </Link>
            </li>
            <li>
              <h3 className="text-2xl font-bold">{t.ways.table.name}</h3>
              <p className="mt-2 max-w-xs text-thread-soft">{t.ways.table.note}</p>
            </li>
            <li className="flex flex-col items-start">
              <h3 className="text-2xl font-bold">{t.ways.delivery.name}</h3>
              <p className="mt-2 max-w-xs text-thread-soft">{b.deliveryEnabled && zones.length ? fmt(t.ways.delivery.note, { fee: formatEGP(cheapest, locale) }) : t.ways.off}</p>
              {b.deliveryEnabled && zones.length > 0 && (
                <Link href={`/${locale}/menu?mode=delivery`} className="btn btn-sm btn-line mt-5">
                  {t.hero.delivery}
                </Link>
              )}
            </li>
          </ul>
        </div>
      </section>

      {pairs.length > 0 && (
        <section className="bg-paper text-ink">
          <div className="mx-auto grid max-w-[86rem] items-start gap-10 px-5 py-20 lg:grid-cols-[minmax(0,34rem)_1fr] lg:gap-20 lg:px-10 lg:py-28">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl lg:sticky lg:top-10">
              <Image src="/demo/iced-latte-poster.webp" alt={ar ? "آيس لاتيه من جوسيبس، والتلج باين فوق القهوة واللبن" : "A Gossips iced latte, ice cubes sitting on coffee and milk"} fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
            </div>
            <div>
              <h2 className="title text-4xl sm:text-5xl lg:text-6xl">{t.pairs.title}</h2>
              <ul className="mt-8 divide-y divide-line">
                {pairs.map(({ drink, pastry }) => (
                  <li key={drink.id} className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5">
                    <div aria-hidden className="flex gap-1.5 max-sm:row-span-2">
                      {[drink, pastry!].map((i) => i.photoUrl && <Image key={i.id} src={i.photoUrl} alt="" width={160} height={160} sizes="80px" className="size-18 rounded-2xl object-cover sm:size-20" />)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg leading-snug font-bold">{ar ? drink.nameAr : drink.nameEn}</p>
                      <p className="text-ink-soft">{ar ? `مع ${pastry!.nameAr}` : `with a ${pastry!.nameEn}`}</p>
                      <p className="num mt-1">{formatEGP(drink.pricePiasters + pastry!.pricePiasters, locale)}</p>
                    </div>
                    <PairButton drink={drink} pastry={pastry!} label={t.pairs.add} done={t.pairs.added} />
                  </li>
                ))}
              </ul>
              <Link href={`/${locale}/menu`} className="btn btn-olive mt-6">
                {t.cart.browse}
              </Link>
            </div>
          </div>
        </section>
      )}

      <section id="sips" className="bg-rust-deep text-thread">
        <div className="mx-auto grid max-w-[86rem] items-center gap-12 px-5 py-20 lg:grid-cols-2 lg:gap-20 lg:px-10 lg:py-28">
          <div>
            <h2 className="title max-w-[12ch] text-4xl sm:text-5xl lg:text-6xl">{t.loyalty.teaser}</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed">{t.loyalty.teaserNote}</p>
          </div>
          <LoyaltyCheck locale={locale} t={t} goal={LOYALTY_GOAL} />
        </div>
      </section>

      {poll && current?.poll && (
        <section className="bg-paper px-5 py-20">
          <div className="mx-auto max-w-xl">
            <PollCard locale={locale} t={t} pollId={current.poll.id} question={ar ? current.poll.questionAr : current.poll.questionEn} initial={poll} />
          </div>
        </section>
      )}

      <section id="find" className="bg-paper text-ink">
        <div className="mx-auto grid max-w-[86rem] items-end gap-10 px-5 py-20 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-20 lg:px-10 lg:py-28">
          <div className="lg:pb-4">
            <h2 className="title max-w-[12ch] text-4xl sm:text-5xl lg:text-6xl">{t.space.title}</h2>
            <dl className="mt-10 grid gap-7 sm:grid-cols-2">
              <div>
                <dt className="label">{t.space.find}</dt>
                <dd className="mt-1 text-lg">{ar ? b.mallNoteAr : b.mallNoteEn}</dd>
                <dd className="text-ink-soft">{ar ? b.addressAr : b.addressEn}</dd>
              </div>
              {hours && (
                <div>
                  <dt className="label">{t.space.hours}</dt>
                  <dd className="num mt-1 text-lg" dir="ltr" style={{ textAlign: ar ? "right" : "left" }}>
                    {hours[0]} – {hours[1]}
                  </dd>
                </div>
              )}
              <div>
                <dt className="label">{t.space.pickup}</dt>
                <dd className="mt-1 text-lg">{ar ? b.pickupPointAr : b.pickupPointEn}</dd>
              </div>
            </dl>
          </div>
          <div className="relative aspect-square overflow-hidden rounded-3xl">
            <Image src="/demo/store-interior.webp" alt={t.space.photo} fill sizes="(min-width: 1024px) 30rem, 100vw" className="object-cover object-bottom" />
          </div>
        </div>
      </section>

      <SiteFooter locale={locale} t={t} whatsapp={b.whatsappPhone} instagram={b.instagramHandle} address={ar ? b.addressAr : b.addressEn} />
    </>
  );
}
