import { notFound } from "next/navigation";
import { desc } from "drizzle-orm";
import { PageHead } from "@/components/admin/PageHead";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

/** "price: 85 to 90" instead of raw JSON. Only the fields that changed. */
function changes(before: unknown, after: unknown, ar: boolean): string[] {
  const a = (before ?? {}) as Record<string, unknown>;
  const b = (after ?? {}) as Record<string, unknown>;
  const show = (v: unknown) => (v === null || v === undefined || v === "" ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v));
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((k) => show(a[k]) !== show(b[k]))
    .map((k) => (k in a && k in b ? `${k}: ${show(a[k])} ${ar ? "بقى" : "to"} ${show(b[k])}` : `${k}: ${show(b[k] ?? a[k])}`));
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("audit:view", locale);
  const rows = await db.select().from(s.auditLog).orderBy(desc(s.auditLog.createdAt)).limit(200);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo" });
  const t = getDict(locale);
  return (
    <div className="max-w-5xl">
      <PageHead title={t.admin.nav.audit} />
      {rows.length === 0 && <p className="text-lg">{t.admin.audit.empty}</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-start">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="py-3 pe-5 text-start">{t.admin.audit.when}</th>
                <th className="pe-5 text-start">{t.admin.audit.who}</th>
                <th className="text-start">{t.admin.audit.what}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="num py-3 pe-5 whitespace-nowrap text-ink-soft">{fmt.format(r.createdAt)}</td>
                  <td className="py-3 pe-5">
                    <bdi dir="ltr">{r.actorEmail}</bdi>
                  </td>
                  <td className="py-3">
                    <span className="font-semibold">{r.action}</span>
                    {changes(r.before, r.after, locale === "ar").map((c) => (
                      <bdi key={c} className="block text-ink-soft">
                        {c}
                      </bdi>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
