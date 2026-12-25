import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, getStaff } from "@/lib/auth/staff";
import { navFor } from "@/lib/auth/permissions";
import { getDict } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/config";
import { LangSwitch } from "@/components/ui/LangSwitch";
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
      <button className="link min-h-11 px-2 text-sm">{t.admin.signOut}</button>
    </form>
  );
  if (!staff) {
    return (
      <div className="flex min-h-dvh flex-col bg-olive text-thread">
        <div aria-hidden className="knit knit-snow h-32" />
        <div className="mx-auto w-full max-w-md px-5 py-14">
          <Wordmark className="h-9" />
          <p className="mt-8 text-xl leading-relaxed">{t.admin.noRole}</p>
          <p className="mt-3 text-thread-soft" dir="ltr" style={{ textAlign: "start" }}>
            {user.email}
          </p>
          <div className="mt-6 -ms-2">{signOut}</div>
        </div>
      </div>
    );
  }
  const nav = navFor(staff.role);
  const links = (Object.keys(nav) as (keyof typeof nav)[]).filter((k) => nav[k]).map((k) => ({ key: k, href: `/${locale}/admin${k === "board" ? "" : `/${k}`}`, label: t.admin.nav[k] }));
  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] print:block">
      <header className="no-print sticky top-0 z-40 bg-olive-deep text-thread lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-4 pt-2 lg:block lg:px-7 lg:pt-6 lg:pb-5">
          <Link href={`/${locale}/admin`} aria-label={t.admin.team} className="flex min-h-11 items-center">
            <Wordmark className="h-6 lg:h-8" />
          </Link>
          <div className="flex items-center lg:hidden">
            <LangSwitch locale={locale} label={t.nav.switchLang} />
            {signOut}
          </div>
        </div>
        <div aria-hidden className="knit knit-edge mb-5 hidden h-10 lg:block" />
        <AdminNav links={links} label={t.admin.team} />
        <div className="mt-auto hidden px-7 pb-6 lg:block">
          <p className="truncate font-semibold">{staff.name || staff.email}</p>
          <p className="text-sm text-thread-soft">{t.admin.staff.roles[staff.role]}</p>
          <div className="mt-3 -ms-2 flex items-center">
            <LangSwitch locale={locale} label={t.nav.switchLang} />
            {signOut}
          </div>
        </div>
      </header>
      <main className="min-w-0 px-4 py-6 lg:px-10 lg:py-9 print:p-0">{children}</main>
    </div>
  );
}
