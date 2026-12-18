"use client";
import { useState, useSyncExternalStore } from "react";
import type { Dict } from "@/lib/i18n/en";
import { fmt } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/money";

type Option = { id: string; labelAr: string; labelEn: string; votes: number };
type Results = { total: number; options: Option[] };

function readVote(pollId: string): string | null {
  try {
    return localStorage.getItem(`gs_poll_${pollId}`);
  } catch {
    return null;
  }
}

function deviceId() {
  try {
    let id = localStorage.getItem("gs_device");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("gs_device", id);
    }
    return id;
  } catch {
    return "";
  }
}

export function PollCard({ locale, t, pollId, question, initial }: { locale: Locale; t: Dict; pollId: string; question: string; initial: Results }) {
  const ar = locale === "ar";
  const stored = useSyncExternalStore(
    () => () => {},
    () => readVote(pollId),
    () => null,
  );
  const [voted, setVoted] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Results | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = voted ?? stored;
  const results = fresh ?? (mine ? initial : null);

  async function vote(optionId: string) {
    if (busy || mine) return;
    setBusy(true);
    const res = await fetch("/api/poll/vote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pollId, optionId, deviceId: deviceId() }) }).catch(() => null);
    const data = res ? ((await res.json().catch(() => null)) as { results?: Results; optionId?: string } | null) : null;
    if (data?.results) {
      const chosen = data.optionId ?? optionId;
      setVoted(chosen);
      setFresh(data.results);
      try {
        localStorage.setItem(`gs_poll_${pollId}`, chosen);
      } catch {
        /* ignore */
      }
    }
    setBusy(false);
  }

  const cardUrl = mine ? `/api/og/poll/${pollId}?option=${mine}&locale=${locale}` : "";
  async function share() {
    try {
      const blob = await (await fetch(cardUrl)).blob();
      const file = new File([blob], "gossips-pick.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "GO&SIPS" });
        return;
      }
    } catch {
      /* fall through */
    }
    window.open(cardUrl, "_blank", "noopener");
  }

  const shown = results ?? initial;
  return (
    <div className="rounded-3xl bg-sand px-6 py-7">
      <h3 className="serif text-3xl">{question}</h3>
      {mine && <p className="mt-1 text-sm text-ink-soft">{t.poll.thanks}</p>}
      <ul className="mt-5 space-y-2">
        {shown.options.map((o) => {
          const pct = shown.total ? Math.round((o.votes / shown.total) * 100) : 0;
          return (
            <li key={o.id}>
              <button
                disabled={!!mine || busy}
                onClick={() => vote(o.id)}
                className={`relative flex min-h-12 w-full items-center justify-between overflow-hidden rounded-xl border px-4 text-start ${mine === o.id ? "border-ink" : "border-ink/20"} disabled:cursor-default`}
              >
                {mine && <span className="absolute inset-y-0 start-0 bg-blush/70 transition-[width] duration-700" style={{ width: `${pct}%` }} aria-hidden />}
                <span className="relative">{ar ? o.labelAr : o.labelEn}</span>
                {mine && <span className="num relative text-sm">{formatNumber(pct, locale)}%</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {mine && (
        <div className="mt-4 flex items-center justify-between">
          <span className="num text-xs text-ink-soft">{fmt(t.poll.votes, { n: formatNumber(shown.total, locale) })}</span>
          <button onClick={share} className="min-h-11 rounded-full bg-ink px-5 text-sm text-paper">
            {t.poll.share}
          </button>
        </div>
      )}
    </div>
  );
}
