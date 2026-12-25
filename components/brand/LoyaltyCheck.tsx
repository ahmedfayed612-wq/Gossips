"use client";
import { useState } from "react";
import { CrossMark } from "@/components/ui/Stitch";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/money";

/** The Sips card: one cross-stitch per drink. Asks for the phone number that was used to order. */
export function LoyaltyCheck({ locale, t, goal }: { locale: Locale; t: Dict; goal: number }) {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<{ stamps: number } | { error: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/loyalty", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ phone }) }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    setResult(data && typeof data.stamps === "number" ? { stamps: data.stamps } : { error: data?.error ?? "generic" });
    setBusy(false);
  }

  const stamps = result && "stamps" in result ? result.stamps : null;
  const sewn = stamps === null ? 0 : stamps % goal;
  const message =
    result && "error" in result
      ? result.error === "phone"
        ? t.checkout.errors.phone
        : t.checkout.errors.generic
      : stamps === null
        ? null
        : stamps === 0
          ? t.loyalty.none
          : sewn === goal - 1
            ? t.loyalty.reward
            : fmt(t.loyalty.stamps, { n: formatNumber(sewn, locale), goal: formatNumber(goal, locale) });

  return (
    <form onSubmit={check} className="overflow-hidden rounded-3xl bg-olive">
      <div aria-hidden className="knit knit-edge h-12" />
      <div className="p-6 sm:p-9">
        <div className="grid grid-cols-6 gap-2 text-deer sm:gap-4">
          {Array.from({ length: goal }, (_, i) => (
            <CrossMark key={i} on={i < sewn} className={`w-full ${i === goal - 1 ? "text-thread" : ""}`} />
          ))}
        </div>
        <p aria-live="polite" className="num mt-5 min-h-6 text-lg">
          {message}
        </p>
        <label className="mt-3 block">
          <span className="font-semibold">{t.loyalty.phone}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" placeholder="010 1234 5678" className="field mt-2 rtl:text-right" />
        </label>
        <button disabled={busy} className="btn btn-thread mt-4 w-full">
          {t.loyalty.check}
        </button>
      </div>
    </form>
  );
}
