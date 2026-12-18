import { notFound } from "next/navigation";
import { MenuPage } from "@/components/order/MenuPage";
import { getTableByToken } from "@/lib/data/menu";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

/** Table QR entry: dine-in mode with the table locked in. No login. */
export default async function Page({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const table = await getTableByToken(token);
  if (!table) notFound();
  return <MenuPage locale={locale} channel="dine_in" table={{ token, label: table.label }} />;
}
