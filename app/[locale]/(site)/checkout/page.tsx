import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/order/CheckoutForm";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { Wordmark } from "@/components/ui/Wordmark";
import { getCatalog, getDeliveryZones, getQueueState } from "@/lib/data/menu";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const [{ items }, queue] = await Promise.all([getCatalog(), getQueueState()]);
  const zones = await getDeliveryZones(queue.branch.id);
  return (
    <>
      <DemoBanner text={t.demo} />
      <header className="bg-olive text-thread">
        <div className="mx-auto flex max-w-[72rem] items-center justify-between px-5 py-2 lg:px-10 lg:py-3">
          <Link href={`/${locale}`} aria-label={t.nav.home} className="flex min-h-11 items-center">
            <Wordmark className="h-6 lg:h-8" />
          </Link>
          <Link href={`/${locale}/menu`} className="link inline-flex min-h-11 items-center">
            {t.common.back}
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-[72rem] px-5 pt-10 lg:px-10 lg:pt-16">
        <h1 className="title mb-8 text-4xl lg:mb-12 lg:text-6xl">{t.checkout.title}</h1>
        <CheckoutForm
          locale={locale}
          t={t}
          items={[...items.values()]}
          zones={zones.map((z) => ({ id: z.id, nameAr: z.nameAr, nameEn: z.nameEn, feePiasters: z.feePiasters, minOrderPiasters: z.minOrderPiasters }))}
          readyIn={queue.readyInMinutes}
          pickupPoint={locale === "ar" ? queue.branch.pickupPointAr : queue.branch.pickupPointEn}
        />
      </div>
    </>
  );
}
