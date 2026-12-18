"use client";
import { useState } from "react";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/money";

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
  const stamps = result && "stamps" in result ? result.stamps : 0;
  return (
    <form onSubmit={check} className="mt-5 space-y-3">
      <label className="block">
        <span className="text-sm">{t.loyalty.phone}</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" dir="ltr" placeholder="010 1234 5678" className="mt-1 h-12 w-full rounded-xl border border-ink/20 bg-paper/70 px-3 text-base" />
      </label>
      <button disabled={busy} className="min-h-12 w-full rounded-full bg-ink px-5 text-paper disabled:opacity-60">
        {t.loyalty.check}
      </button>
      {result && "error" in result && <p className="text-sm">{result.error === "phone" ? t.checkout.errors.phone : t.checkout.errors.generic}</p>}
      {result && "stamps" in result && (
        <div aria-live="polite">
          <div className="mt-2 flex gap-2">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} className={`size-9 rounded-full border ${i < stamps % goal ? "border-ink bg-blush" : "border-ink/20"}`} />
            ))}
          </div>
          <p className="num mt-2 text-sm">
            {stamps === 0 ? t.loyalty.none : stamps % goal === goal - 1 ? t.loyalty.reward : fmt(t.loyalty.stamps, { n: formatNumber(stamps % goal, locale), goal: formatNumber(goal, locale) })}
          </p>
        </div>
      )}
    </form>
  );
}
