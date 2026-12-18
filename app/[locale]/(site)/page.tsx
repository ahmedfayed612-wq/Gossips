import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FourCorners } from "@/components/brand/FourCorners";
import { HeroCup } from "@/components/brand/HeroCup";
import { LoyaltyCheck } from "@/components/brand/LoyaltyCheck";
import { PairButton } from "@/components/brand/PairButton";
import { PollCard } from "@/components/brand/PollCard";
import { Reveal } from "@/components/brand/Reveal";
import { SeasonShowcase } from "@/components/brand/SeasonShowcase";
import { SiteFooter } from "@/components/brand/SiteFooter";
import { ItemPhoto } from "@/components/order/ItemPhoto";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { PageView } from "@/components/ui/PageView";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Mascot } from "@/components/ui/Mascot";
import { Wordmark } from "@/components/ui/Wordmark";
import { getCatalog, getCurrentSeason, getPollResults, getQueueState } from "@/lib/data/menu";
import { LOYALTY_GOAL } from "@/lib/orders/engine";
import { fmt, getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";

export const dynamic = "force-dynamic";

const FEATURED_PAIRS = ["ice-latte", "midnight-matcha", "ice-gossips-coffee"];

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const ar = locale === "ar";
  const [{ items }, queue, current] = await Promise.all([getCatalog(), getQueueState(), getCurrentSeason()]);
  const season = current?.season;
  const scene = season?.scene ?? { lidCharm: "none", sleeve: "plain", liquid: "latte" };
  const corners = season ? (ar ? season.microcopyAr : season.microcopyEn) : t.hero.corners;
  const seasonItems = (current?.itemIds ?? []).map((id) => items.get(id)).filter((i) => !!i);
  const poll = current?.poll ? await getPollResults(current.poll.id) : null;
  const pairs = [...items.values()]
    .filter((i) => FEATURED_PAIRS.includes(i.slug) && i.pairing)
    .map((drink) => ({ drink, pastry: items.get(drink.pairing!.suggestedItemId)! }))
    .filter((p) => p.pastry && !p.pastry.soldOut && !p.drink.soldOut);
  const b = queue.branch;

  return (
    <div style={{ ["--season-accent" as string]: season?.accent ?? "#D9772B" }}>
      <DemoBanner text={t.demo} />
      <PageView />
      {/* 1. Hero: sip slow */}
      <HeroCup scene={scene}>
        <FourCorners corners={corners} className="top-12" />
        <div className="relative z-10 flex items-center justify-between px-5 pt-4">
          <span className="w-16" />
          <Wordmark className="h-6 w-auto" arabic={false} />
          <LangSwitch locale={locale} label={t.nav.switchLang} className="w-16 justify-end" />
        </div>
        <div className="relative z-10 mt-auto px-5 pb-[max(5.5rem,env(safe-area-inset-bottom))] text-center">
          <h1 className="display text-[2.6rem] leading-[0.95] text-sage-deep" dir="ltr">
            {t.hero.line1}
            <br />
            {t.hero.line2}
          </h1>
          <div className="mx-auto mt-6 flex max-w-sm gap-3">
            <Link href={`/${locale}/menu?mode=pickup`} className="fast flex min-h-14 flex-1 items-center justify-center rounded-full bg-ink px-5 font-semibold text-paper active:scale-[0.98]">
              {t.hero.skip}
            </Link>
            {b.deliveryEnabled && (
              <Link href={`/${locale}/menu?mode=delivery`} className="fast flex min-h-14 flex-1 items-center justify-center rounded-full border border-ink bg-paper/70 px-5 font-semibold active:scale-[0.98]">
                {t.hero.delivery}
              </Link>
            )}
          </div>
          <p className="num mt-3 text-sm text-ink-soft">{queue.pickupPaused ? t.hero.paused : fmt(t.hero.readyIn, { min: formatNumber(queue.readyInMinutes, locale) })}</p>
        </div>
      </HeroCup>

      {/* 2. This season */}
      {season && seasonItems.length > 0 && (
        <section className="mx-auto max-w-2xl px-5 py-24">
          <Reveal>
            <p className="micro">{t.season.eyebrow}</p>
            <h2 className="serif mt-2 text-5xl leading-none">{ar ? season.nameAr : season.nameEn}</h2>
            <p className="mt-3 max-w-sm text-ink-soft">{ar ? season.taglineAr : season.taglineEn}</p>
          </Reveal>
          <div className="mt-12">
            <SeasonShowcase
              locale={locale}
              t={t}
              items={seasonItems}
              charmName={ar ? season.charmNameAr : season.charmNameEn}
              charmsLeft={current!.charmsLeft}
              scene={scene}
            />
          </div>
          {poll && current?.poll && (
            <Reveal className="mt-16">
              <PollCard locale={locale} t={t} pollId={current.poll.id} question={ar ? current.poll.questionAr : current.poll.questionEn} initial={poll} />
            </Reveal>
          )}
          <Link href={`/${locale}/season/${season.slug}`} className="mt-10 inline-flex min-h-11 items-center text-sm underline underline-offset-4">
            {t.season.seeAll}
          </Link>
        </section>
      )}

      {/* 3. Pairings */}
      {pairs.length > 0 && (
        <section className="bg-sand/50 py-24">
          <div className="mx-auto max-w-2xl px-5">
            <Reveal>
              <p className="micro">{t.pairs.eyebrow}</p>
            </Reveal>
            <ul className="mt-8 space-y-10">
              {pairs.map(({ drink, pastry }) => (
                <Reveal as="li" key={drink.id} className="flex items-center gap-4">
                  <div className="flex shrink-0 -space-x-4 rtl:space-x-reverse">
                    <ItemPhoto item={drink} locale={locale} className="size-20 rounded-full ring-4 ring-paper" sizes="80px" />
                    <ItemPhoto item={pastry} locale={locale} className="size-20 rounded-full ring-4 ring-paper" sizes="80px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="serif text-2xl leading-tight">
                      {ar ? drink.nameAr : drink.nameEn} <span className="text-ink-soft">+</span> {ar ? pastry.nameAr : pastry.nameEn}
                    </p>
                    <p className="num text-sm text-ink-soft">{formatEGP(drink.pricePiasters + pastry.pricePiasters, locale)}</p>
                  </div>
                  <PairButton drink={drink} pastry={pastry} label={t.pairs.add} done={t.pairs.added} />
                </Reveal>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 4. The space */}
      <section className="mx-auto max-w-2xl px-5 py-24">
        <Reveal>
          <p className="micro">{t.space.eyebrow}</p>
          <h2 className="serif mt-2 text-5xl leading-none">{ar ? b.nameAr : b.nameEn}</h2>
        </Reveal>
        <Reveal className="mt-8 grid grid-cols-2 gap-3">
          <div className="relative aspect-[3/4] overflow-hidden bg-sand">
            <Image src="/demo/store-interior.webp" alt={ar ? "داخل جوسيبس" : "Inside Gossips"} fill sizes="45vw" className="object-cover" style={{ filter: "saturate(.85) contrast(.92)" }} />
          </div>
          <div className="relative mt-10 aspect-[3/4] overflow-hidden bg-sand">
            <Image src="/demo/pumpkin-cups-bar.webp" alt={ar ? "كوبايتين على البار" : "Two cups at the bar"} fill sizes="45vw" className="object-cover" style={{ filter: "saturate(.85) contrast(.92)" }} />
          </div>
        </Reveal>
        <Reveal className="mt-10 grid gap-6 text-sm sm:grid-cols-3">
          <div>
            <p className="micro">{t.space.find}</p>
            <p className="mt-1">{ar ? b.mallNoteAr : b.mallNoteEn}</p>
            <p className="text-ink-soft">{ar ? b.addressAr : b.addressEn}</p>
          </div>
          <div>
            <p className="micro">{t.space.pickup}</p>
            <p className="mt-1">{ar ? b.pickupPointAr : b.pickupPointEn}</p>
          </div>
          <div>
            <p className="micro">{t.space.hours}</p>
            <p className="num mt-1" dir="ltr">
              {b.hours.sat ? `${b.hours.sat[0]} – ${b.hours.sat[1]}` : "—"}
            </p>
          </div>
        </Reveal>
      </section>

      {/* 5. Sips loyalty teaser */}
      <section className="bg-blush/60 py-24">
        <div className="mx-auto max-w-md px-5">
          <Reveal className="text-center">
            <Mascot mood="ready" className="mx-auto h-28 w-28" />
            <p className="micro mt-4 text-ink">{t.loyalty.eyebrow}</p>
            <h2 className="serif mt-2 text-4xl">{t.loyalty.teaser}</h2>
            <p className="mt-2 text-sm">{t.loyalty.teaserNote}</p>
          </Reveal>
          <LoyaltyCheck locale={locale} t={t} goal={LOYALTY_GOAL} />
        </div>
      </section>

      <SiteFooter locale={locale} t={t} whatsapp={b.whatsappPhone} instagram={b.instagramHandle} address={ar ? b.addressAr : b.addressEn} />
    </div>
  );
}
