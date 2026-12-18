import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, getStaff } from "@/lib/auth/staff";
import { navFor } from "@/lib/auth/permissions";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Mascot } from "@/components/ui/Mascot";
import { Wordmark } from "@/components/ui/Wordmark";
import { AdminNav } from "@/components/admin/AdminNav";
import { signOutAction } from "../(auth)/actions";

export const dynamic = "force-dynamic";

/** Every dashboard page is gated here AND each action checks the role again on the server. */
export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/admin/sign-in`);
  const staff = await getStaff();
  const signOut = (
    <form action={signOutAction}>
      <input type="hidden" name="locale" value={locale} />
      <button className="min-h-11 px-3 text-sm underline underline-offset-4">{t.admin.signOut}</button>
    </form>
  );
  if (!staff) {
    return (
      <div className="mx-auto mt-24 max-w-sm px-5 text-center">
        <Mascot mood="sad" className="mx-auto h-28 w-28" />
        <p className="mt-4">{t.admin.noRole}</p>
        <p className="mt-1 text-sm text-ink-soft" dir="ltr">
          {user.email}
        </p>
        <div className="mt-6 flex justify-center">{signOut}</div>
      </div>
    );
  }
  const nav = navFor(staff.role);
  const links = (Object.keys(nav) as (keyof typeof nav)[]).filter((k) => nav[k]).map((k) => ({ key: k, href: `/${locale}/admin${k === "board" ? "" : `/${k}`}`, label: t.admin.nav[k] }));
  return (
    <div className="min-h-dvh bg-paper">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <Link href={`/${locale}/admin`} className="flex min-h-11 items-center gap-3">
            <Wordmark className="h-5 w-auto" />
            <span className="micro hidden sm:inline">{locale === "ar" ? "الفريق" : "STAFF"}</span>
          </Link>
          <div className="flex items-center gap-1 text-sm">
            <span className="hidden text-ink-soft md:inline">
              {staff.name || staff.email} · {t.admin.staff.roles[staff.role]}
            </span>
            <LangSwitch locale={locale} label={t.nav.switchLang} />
            {signOut}
          </div>
        </div>
        <AdminNav links={links} />
      </header>
      <main className="px-4 py-5">{children}</main>
    </div>
  );
}
