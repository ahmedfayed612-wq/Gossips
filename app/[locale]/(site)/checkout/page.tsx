import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/order/CheckoutForm";
import { DemoBanner } from "@/components/ui/DemoBanner";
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
      <div className="mx-auto max-w-lg px-5 pt-4">
        <Link href={`/${locale}/menu`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          {t.common.back}
        </Link>
        <h1 className="serif mt-2 mb-6 text-4xl">{t.checkout.title}</h1>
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
