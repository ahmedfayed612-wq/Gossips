"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { Mascot } from "@/components/ui/Mascot";

type Action = (s: { error: string } | null, f: FormData) => Promise<{ error: string } | null>;

export function AuthForm({ locale, t, mode, action }: { locale: Locale; t: Dict; mode: "in" | "up"; action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const field = "mt-1 h-12 w-full rounded-xl border border-line bg-white/70 px-3 text-base";
  const msg = state?.error === "rate_limited" ? "Too many attempts. Wait a few minutes." : state?.error === "taken" ? "That email cannot be used." : state?.error ? (locale === "ar" ? "الإيميل أو الباسورد غلط." : "Wrong email or password.") : null;
  return (
    <form action={formAction} className="mx-auto mt-16 max-w-sm space-y-4 px-5">
      <Mascot className="mx-auto h-24 w-24" />
      <h1 className="serif text-center text-4xl">{mode === "in" ? t.admin.signIn : t.admin.signUp}</h1>
      <input type="hidden" name="locale" value={locale} />
      {mode === "up" && (
        <label className="block text-sm">
          {t.admin.name}
          <input name="name" required maxLength={60} className={field} autoComplete="name" />
        </label>
      )}
      <label className="block text-sm">
        {t.admin.email}
        <input name="email" type="email" required className={field} autoComplete="email" dir="ltr" />
      </label>
      <label className="block text-sm">
        {t.admin.password}
        <input name="password" type="password" required minLength={8} className={field} autoComplete={mode === "in" ? "current-password" : "new-password"} dir="ltr" />
      </label>
      {msg && (
        <p role="alert" className="text-sm">
          {msg}
        </p>
      )}
      <button disabled={pending} className="min-h-12 w-full rounded-full bg-ink font-semibold text-paper disabled:opacity-60">
        {mode === "in" ? t.admin.signIn : t.admin.signUp}
      </button>
      <p className="text-center text-sm">
        <Link href={`/${locale}/admin/${mode === "in" ? "sign-up" : "sign-in"}`} className="underline underline-offset-4">
          {mode === "in" ? t.admin.signUp : t.admin.signIn}
        </Link>
      </p>
    </form>
  );
}
