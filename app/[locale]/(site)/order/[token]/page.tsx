import { notFound } from "next/navigation";
import { OrderStatus } from "@/components/order/OrderStatus";
import { DemoBanner } from "@/components/ui/DemoBanner";
import { getDefaultBranch } from "@/lib/data/menu";
import { LOYALTY_GOAL, getPublicOrder } from "@/lib/orders/engine";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const order = await getPublicOrder(token);
  if (!order) notFound();
  const branch = await getDefaultBranch();
  const t = getDict(locale);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return (
    <>
      <DemoBanner text={t.demo} />
      <OrderStatus
        locale={locale}
        t={t}
        token={token}
        initial={order}
        whatsapp={branch.whatsappPhone}
        loyaltyGoal={LOYALTY_GOAL}
        shareUrl={`${site}/${locale}?utm_source=share&utm_medium=order_status&utm_campaign=story_card`}
      />
    </>
  );
}
