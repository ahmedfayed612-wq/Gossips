import { notFound } from "next/navigation";
import { SimpleForm } from "@/components/admin/SimpleForm";
import { updateSettings } from "@/lib/admin/actions";
import { can } from "@/lib/auth/permissions";
import { requirePage } from "@/lib/auth/page";
import { getDefaultBranch } from "@/lib/data/menu";
import { fmt, getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const staff = await requirePage("settings:edit", locale);
  const t = getDict(locale);
  const b = await getDefaultBranch();
  const num = (name: string, label: string, value: number) => (
    <label className="text-sm">
      {label}
      <input name={name} type="number" min="0" defaultValue={value} className="num mt-1 block h-11 w-full rounded-lg border border-line bg-white/70 px-2" dir="ltr" />
    </label>
  );
  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <SimpleForm action={updateSettings} savedLabel="✓" className="grid gap-4 sm:grid-cols-2">
        {num("avgPrepMinutes", t.admin.settings.prep, b.avgPrepMinutes)}
        {num("minQuoteMinutes", t.admin.settings.minQuote, b.minQuoteMinutes)}
        {num("parallelBaristas", t.admin.settings.baristas, b.parallelBaristas)}
        {num("rushThreshold", t.admin.settings.rush, b.rushThreshold)}
        {num("rushExtraMinutes", t.admin.settings.rushExtra, b.rushExtraMinutes)}
        {num("lateThresholdMinutes", t.admin.settings.late, b.lateThresholdMinutes)}
        <label className="text-sm">
          {t.space.pickup} (EN)
          <input name="pickupPointEn" defaultValue={b.pickupPointEn} className="mt-1 block h-11 w-full rounded-lg border border-line bg-white/70 px-2" dir="ltr" />
        </label>
        <label className="text-sm">
          {t.space.pickup} (AR)
          <input name="pickupPointAr" defaultValue={b.pickupPointAr} className="mt-1 block h-11 w-full rounded-lg border border-line bg-white/70 px-2" dir="rtl" />
        </label>
        <label className="text-sm">
          WhatsApp (20XXXXXXXXXX)
          <input name="whatsappPhone" defaultValue={b.whatsappPhone} pattern="20\d{10}" className="num mt-1 block h-11 w-full rounded-lg border border-line bg-white/70 px-2" dir="ltr" />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="deliveryEnabled" defaultChecked={b.deliveryEnabled} className="size-5" /> {t.admin.settings.delivery}
        </label>
        <button className="min-h-12 rounded-full bg-ink px-6 text-paper sm:col-span-2 sm:w-fit">{t.admin.settings.save}</button>
      </SimpleForm>
      {can(staff.role, "payments:view") && (
        <section className="rounded-2xl border border-line p-5">
          <h2 className="micro">{t.admin.settings.payments}</h2>
          {/* Shows connection state and mode only. Never the keys. */}
          <p className="mt-2">{fmt(t.admin.settings.paymob, { mode: process.env.PAYMOB_MODE === "live" ? "live" : process.env.PAYMOB_MODE === "test" ? "test" : locale === "ar" ? "مش متوصل (كاش بس)" : "not connected (cash only)" })}</p>
        </section>
      )}
    </div>
  );
}
