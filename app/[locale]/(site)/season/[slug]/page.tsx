import Link from "next/link";
import { notFound } from "next/navigation";
import { CupStill } from "@/components/brand/CupStill";
import { FourCorners } from "@/components/brand/FourCorners";
import { PollCard } from "@/components/brand/PollCard";
import { Reveal } from "@/components/brand/Reveal";
import { SeasonShowcase } from "@/components/brand/SeasonShowcase";
import { SiteFooter } from "@/components/brand/SiteFooter";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { PageView } from "@/components/ui/PageView";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Wordmark } from "@/components/ui/Wordmark";
import { getCatalog, getPollResults, getQueueState, getSeasonBySlug } from "@/lib/data/menu";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

/** Full-page campaign for the Instagram bio link and story link stickers. */
export default async function SeasonPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const data = await getSeasonBySlug(slug);
  if (!data) notFound();
  const t = getDict(locale);
  const ar = locale === "ar";
  const { season } = data;
  const [{ items }, queue] = await Promise.all([getCatalog(), getQueueState()]);
  const seasonItems = data.itemIds.map((id) => items.get(id)).filter((i) => !!i);
  const poll = data.poll ? await getPollResults(data.poll.id) : null;
  const b = queue.branch;
  return (
    <div style={{ ["--season-accent" as string]: season.accent }}>
      <DemoBanner text={t.demo} />
      <PageView />
      <section className="relative flex min-h-[100svh] flex-col bg-sand">
        <FourCorners corners={ar ? season.microcopyAr : season.microcopyEn} className="top-12" />
        <div className="relative z-10 flex items-center justify-between px-5 pt-4">
          <Link href={`/${locale}`} aria-label={t.nav.home} className="w-16">
            <span className="sr-only">{t.nav.home}</span>
          </Link>
          <Wordmark className="h-6 w-auto" />
          <LangSwitch locale={locale} label={t.nav.switchLang} className="w-16 justify-end" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center px-5 pt-16 text-center">
          <h1 className="serif text-6xl leading-none">{ar ? season.nameAr : season.nameEn}</h1>
          <p className="mt-4 max-w-xs text-ink-soft">{ar ? season.taglineAr : season.taglineEn}</p>
          <CupStill scene={season.scene} className="mt-8 h-[42svh] w-auto" />
          <Link href={`/${locale}/menu?mode=pickup&utm_source=instagram&utm_medium=bio&utm_campaign=${season.slug}#cat-seasonal`} className="mt-8 flex min-h-14 items-center rounded-full bg-ink px-8 font-semibold text-paper">
            {t.hero.skip}
          </Link>
        </div>
      </section>
      <section className="mx-auto max-w-2xl px-5 py-24">
        <SeasonShowcase locale={locale} t={t} items={seasonItems} charmName={ar ? season.charmNameAr : season.charmNameEn} charmsLeft={data.charmsLeft} scene={season.scene} />
        {poll && data.poll && (
          <Reveal className="mt-16">
            <PollCard locale={locale} t={t} pollId={data.poll.id} question={ar ? data.poll.questionAr : data.poll.questionEn} initial={poll} />
          </Reveal>
        )}
      </section>
      <SiteFooter locale={locale} t={t} whatsapp={b.whatsappPhone} instagram={b.instagramHandle} address={ar ? b.addressAr : b.addressEn} />
    </div>
  );
}
