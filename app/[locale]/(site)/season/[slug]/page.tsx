import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PollCard } from "@/components/brand/PollCard";
import { SiteFooter } from "@/components/brand/SiteFooter";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { PageView } from "@/components/ui/PageView";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { StitchText } from "@/components/ui/Stitch";
import { getCatalog, getPollResults, getQueueState, getSeasonBySlug } from "@/lib/data/menu";
import { fmt, getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { formatEGP, formatNumber } from "@/lib/money";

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
  const name = ar ? season.nameAr : season.nameEn;
  const charm = ar ? season.charmNameAr : season.charmNameEn;
  const orderHref = (slug?: string) => `/${locale}/menu?mode=pickup&utm_source=instagram&utm_medium=bio&utm_campaign=${season.slug}${slug ? `&item=${slug}` : ""}`;
  return (
    <>
      <PageView />
      <div className="flex min-h-[100svh] flex-col overflow-hidden bg-olive text-thread">
        <DemoBanner text={t.demo} />
        <SiteHeader locale={locale} t={t} />
        <section className="mx-auto grid w-full max-w-[86rem] flex-1 items-center gap-4 px-5 pb-10 lg:grid-cols-2 lg:gap-16 lg:px-10">
          <div className="order-2 lg:order-1">
            <h1>
              <StitchText text={name} className="sew h-auto w-full max-w-xl text-deer" fallbackClassName="title block text-6xl text-deer lg:text-8xl" />
            </h1>
            <p className="mt-6 max-w-[40ch] text-xl leading-relaxed">{ar ? season.taglineAr : season.taglineEn}</p>
            {charm && <p className="num mt-3 text-thread-soft">{data.charmsLeft > 0 ? fmt(t.season.charmLeft, { charm, n: formatNumber(data.charmsLeft, locale) }) : fmt(t.season.charmGone, { charm })}</p>}
            <Link href={orderHref(seasonItems[0]?.slug)} className="btn btn-thread mt-8 w-full sm:w-auto">
              {t.hero.skip}
            </Link>
          </div>
          <div className="relative order-1 mx-auto w-full max-w-[17rem] sm:max-w-sm lg:order-2 lg:max-w-xl">
            <div aria-hidden className="knit knit-snow absolute inset-x-[-100vw] top-[32%] h-[34%]" />
            <div aria-hidden className="absolute inset-y-[18%] left-[4%] w-[82%] bg-[radial-gradient(closest-side,rgb(20_14_4/0.62),transparent)]" />
            <Image src="/cup/hero.webp" alt={t.hero.cupAlt} width={1400} height={1500} priority sizes="(min-width: 1024px) 36rem, 24rem" className="relative h-auto w-full" />
          </div>
        </section>
      </div>

      {seasonItems.length > 0 && (
        <section className="bg-paper">
          <div className="mx-auto max-w-[60rem] px-5 py-20 lg:py-28">
            <h2 className="title text-4xl lg:text-6xl">{t.season.items}</h2>
            <ul className="mt-8 divide-y divide-line">
              {seasonItems.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-6">
                  <div className="min-w-0 flex-1 basis-64">
                    <h3 className="text-2xl font-bold">{ar ? item.nameAr : item.nameEn}</h3>
                    <p className="mt-1 max-w-[48ch] text-ink-soft">{ar ? item.descriptionAr : item.descriptionEn}</p>
                  </div>
                  <span className="num text-xl">{formatEGP(item.pricePiasters, locale)}</span>
                  <Link href={orderHref(item.slug)} className="btn btn-olive">
                    {t.season.order}
                  </Link>
                </li>
              ))}
            </ul>
            {poll && data.poll && (
              <div className="mt-16">
                <PollCard locale={locale} t={t} pollId={data.poll.id} question={ar ? data.poll.questionAr : data.poll.questionEn} initial={poll} />
              </div>
            )}
          </div>
        </section>
      )}
      <SiteFooter locale={locale} t={t} whatsapp={b.whatsappPhone} instagram={b.instagramHandle} address={ar ? b.addressAr : b.addressEn} />
    </>
  );
}
