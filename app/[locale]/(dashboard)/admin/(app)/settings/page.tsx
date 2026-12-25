import { notFound } from "next/navigation";
import { PageHead } from "@/components/admin/PageHead";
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
    <label className="flex flex-col justify-between gap-1.5 font-semibold">
      {label}
      <input name={name} type="number" min="0" defaultValue={value} className="field num font-normal" dir="ltr" />
    </label>
  );
  return (
    <div className="max-w-4xl space-y-10">
      <PageHead title={t.admin.nav.settings} />
      <SimpleForm action={updateSettings} savedLabel="✓" className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        <h2 className="text-xl font-bold sm:col-span-2">{t.admin.settings.speed}</h2>
        {num("avgPrepMinutes", t.admin.settings.prep, b.avgPrepMinutes)}
        {num("minQuoteMinutes", t.admin.settings.minQuote, b.minQuoteMinutes)}
        {num("parallelBaristas", t.admin.settings.baristas, b.parallelBaristas)}
        {num("rushThreshold", t.admin.settings.rush, b.rushThreshold)}
        {num("rushExtraMinutes", t.admin.settings.rushExtra, b.rushExtraMinutes)}
        {num("lateThresholdMinutes", t.admin.settings.late, b.lateThresholdMinutes)}
        <h2 className="mt-6 text-xl font-bold sm:col-span-2">{t.admin.settings.place}</h2>
        <label className="font-semibold">
          {t.space.pickup} (English)
          <input name="pickupPointEn" defaultValue={b.pickupPointEn} className="field mt-1.5 font-normal" dir="ltr" />
        </label>
        <label className="font-semibold">
          {t.space.pickup} (عربي)
          <input name="pickupPointAr" defaultValue={b.pickupPointAr} className="field mt-1.5 font-normal" dir="rtl" />
        </label>
        <label className="font-semibold">
          WhatsApp (20XXXXXXXXXX)
          <input name="whatsappPhone" defaultValue={b.whatsappPhone} pattern="20\d{10}" className="field num mt-1.5 font-normal" dir="ltr" />
        </label>
        <label className="flex min-h-12 items-center gap-3 self-end font-semibold">
          <input type="checkbox" name="deliveryEnabled" defaultChecked={b.deliveryEnabled} className="size-6 accent-[var(--gs-olive)]" /> {t.admin.settings.delivery}
        </label>
        <button className="btn btn-olive mt-4 sm:col-span-2 sm:w-fit">{t.admin.settings.save}</button>
      </SimpleForm>
      {can(staff.role, "payments:view") && (
        <section className="rounded-3xl bg-paper-deep p-5 sm:p-7">
          <h2 className="text-xl font-bold">{t.admin.settings.payments}</h2>
          {/* Shows connection state and mode only. Never the keys. */}
          <p className="mt-2">{fmt(t.admin.settings.paymob, { mode: process.env.PAYMOB_MODE === "live" ? "live" : process.env.PAYMOB_MODE === "test" ? "test" : locale === "ar" ? "مش متوصل (كاش بس)" : "not connected (cash only)" })}</p>
        </section>
      )}
    </div>
  );
}
