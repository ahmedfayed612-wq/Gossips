import { notFound } from "next/navigation";
import { MenuPage } from "@/components/order/MenuPage";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ mode?: string; item?: string }> }) {
  const [{ locale }, { mode, item }] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const channel = mode === "delivery" ? "delivery" : mode === "pickup" ? "pickup" : null;
  return <MenuPage locale={locale} channel={channel} table={null} item={typeof item === "string" ? item : null} />;
}
