"use client";
import Image from "next/image";
import Link from "next/link";
import { useActionState } from "react";
import type { Dict } from "@/lib/i18n/en";
import type { Locale } from "@/lib/i18n/config";
import { LangSwitch } from "@/components/ui/LangSwitch";
import { Wordmark } from "@/components/ui/Wordmark";

type Action = (s: { error: string } | null, f: FormData) => Promise<{ error: string } | null>;

export function AuthForm({ locale, t, mode, action }: { locale: Locale; t: Dict; mode: "in" | "up"; action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const ar = locale === "ar";
  const msg =
    state?.error === "rate_limited"
      ? ar
        ? "محاولات كتير. استنى كام دقيقة وجرّب تاني."
        : "Too many attempts. Wait a few minutes, then try again."
      : state?.error === "taken"
        ? ar
          ? "الإيميل ده مش هينفع. جرّب واحد تاني."
          : "That email cannot be used. Try another one."
        : state?.error
          ? ar
            ? "الإيميل أو الباسورد غلط."
            : "Wrong email or password."
          : null;
  const title = mode === "in" ? t.admin.signIn : t.admin.signUp;
  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,34rem)_1fr]">
      <div className="flex flex-col px-5 py-4 sm:px-10 lg:min-h-dvh lg:px-14 lg:py-8">
        <div className="flex items-center justify-between text-olive">
          <Wordmark className="h-8" />
          <LangSwitch locale={locale} label={t.nav.switchLang} />
        </div>
        <form action={formAction} className="my-auto w-full max-w-md space-y-5 py-12">
          <h1 className="title mb-8 text-4xl lg:text-5xl">{title}</h1>
          <input type="hidden" name="locale" value={locale} />
          {mode === "up" && (
            <label className="block font-semibold">
              {t.admin.name}
              <input name="name" required maxLength={60} className="field mt-2 font-normal" autoComplete="name" />
            </label>
          )}
          <label className="block font-semibold">
            {t.admin.email}
            <input name="email" type="email" required className="field mt-2 font-normal" autoComplete="email" dir="ltr" />
          </label>
          <label className="block font-semibold">
            {t.admin.password}
            <input name="password" type="password" required minLength={8} className="field mt-2 font-normal" autoComplete={mode === "in" ? "current-password" : "new-password"} dir="ltr" />
          </label>
          {msg && (
            <p role="alert" className="font-medium text-rust">
              {msg}
            </p>
          )}
          <button disabled={pending} className="btn btn-olive w-full">
            {title}
          </button>
          <p>
            <Link href={`/${locale}/admin/${mode === "in" ? "sign-up" : "sign-in"}`} className="link inline-flex min-h-11 items-center">
              {mode === "in" ? t.admin.signUp : t.admin.signIn}
            </Link>
          </p>
        </form>
      </div>
      <div aria-hidden className="relative hidden items-center justify-center overflow-hidden bg-olive lg:flex">
        <div className="relative w-[min(80%,40rem)]">
          <div className="knit knit-deer absolute inset-x-[-100vw] top-[25%] h-[29%]" />
          <div className="absolute inset-y-[18%] left-[4%] w-[82%] bg-[radial-gradient(closest-side,rgb(20_14_4/0.62),transparent)]" />
          <Image src="/cup/hero.webp" alt="" width={1400} height={1500} loading="eager" sizes="40rem" className="relative h-auto w-full" />
        </div>
      </div>
    </div>
  );
}
