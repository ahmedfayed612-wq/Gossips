import { notFound } from "next/navigation";
import { AuthForm } from "@/components/admin/AuthForm";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { signInAction } from "../actions";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <AuthForm locale={locale} t={getDict(locale)} mode="in" action={signInAction} />;
}
