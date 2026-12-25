import { notFound } from "next/navigation";
import { sql } from "drizzle-orm";
import { PageHead } from "@/components/admin/PageHead";
import { StaffRow } from "@/components/admin/StaffRow";
import { requirePage } from "@/lib/auth/page";
import { db } from "@/lib/db";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

/** Owner only: give a role to someone who created a staff login, or remove it. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const me = await requirePage("staff:manage", locale);
  const t = getDict(locale);
  const rows = await db.execute<{ id: string; email: string; name: string; role: string | null }>(sql`
    select u.id, u.email, coalesce(u.name, '') as name, sr.role::text as role
    from neon_auth."user" u left join staff_roles sr on sr.user_id = u.id
    order by sr.role nulls first, u."createdAt" desc limit 300`);
  const labels = { roles: t.admin.staff.roles, grant: t.admin.staff.grant, revoke: t.admin.staff.revoke };
  const pending = rows.rows.filter((r) => !r.role);
  const staff = rows.rows.filter((r) => r.role);
  return (
    <div className="max-w-4xl space-y-10">
      <PageHead title={t.admin.nav.staff} />
      {pending.length > 0 && (
        <section className="rounded-3xl bg-paper-deep p-5 sm:p-7 [&_.field]:bg-paper">
          <h2 className="text-xl font-bold">{t.admin.staff.pending}</h2>
          <ul className="divide-y divide-line">
            {pending.map((r) => (
              <StaffRow key={r.id} userId={r.id} email={r.email} name={r.name} role={null} labels={labels} self={false} />
            ))}
          </ul>
        </section>
      )}
      <section>
        <ul className="divide-y divide-line">
          {staff.map((r) => (
            <StaffRow key={r.id} userId={r.id} email={r.email} name={r.name} role={r.role} labels={labels} self={r.id === me.userId} />
          ))}
        </ul>
      </section>
    </div>
  );
}
