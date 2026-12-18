import { notFound } from "next/navigation";
import { desc } from "drizzle-orm";
import { requirePage } from "@/lib/auth/page";
import { db, schema as s } from "@/lib/db";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requirePage("audit:view", locale);
  const rows = await db.select().from(s.auditLog).orderBy(desc(s.auditLog.createdAt)).limit(200);
  const fmt = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Cairo" });
  return (
    <div className="mx-auto max-w-4xl overflow-x-auto">
      <table className="w-full text-start text-sm">
        <thead className="micro">
          <tr>
            <th className="py-2 text-start">When</th>
            <th className="text-start">Who</th>
            <th className="text-start">Action</th>
            <th className="text-start">Before → After</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="num py-2 pe-3 whitespace-nowrap">{fmt.format(r.createdAt)}</td>
              <td className="pe-3" dir="ltr">
                {r.actorEmail}
              </td>
              <td className="pe-3">{r.action}</td>
              <td className="font-mono text-xs" dir="ltr">
                {JSON.stringify(r.before)} → {JSON.stringify(r.after)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
