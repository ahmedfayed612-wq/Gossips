/**
 * Dashboard charts, drawn on the server in plain HTML. Every chart shows one measure, so it uses
 * one hue (olive) and labels its values directly. Values also appear on hover and on focus.
 */
export function BarList({ rows, max }: { rows: { key: string; label: string; note?: string; value: number; text: string }[]; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0">
              {r.label}
              {r.note && <span className="num ms-2 text-sm text-ink-soft">{r.note}</span>}
            </span>
            <span className="num shrink-0 font-semibold">{r.text}</span>
          </div>
          <div aria-hidden className="mt-1.5 h-2.5 rounded-e bg-paper-deep">
            <div className="h-full rounded-e bg-olive" style={{ width: `${Math.max(r.value ? 1 : 0, (r.value / top) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DayBars({ days, caption }: { days: { key: string; short: string; long: string; value: number; text: string }[]; caption: string }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  const peak = days.reduce((a, b) => (b.value > a.value ? b : a), days[0]);
  const every = days.length > 10 ? 5 : 1;
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <ol className="flex h-56 items-end gap-0.5 border-b border-line sm:gap-1.5">
        {days.map((d, i) => (
          <li key={d.key} tabIndex={0} aria-label={`${d.long}: ${d.text}`} className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-offset-0">
            <div className="w-full max-w-14 rounded-t bg-olive group-hover:bg-rust group-focus:bg-rust" style={{ height: `${(d.value / max) * 82}%`, minHeight: d.value ? 2 : 0 }} />
            <span
              className={`num pointer-events-none absolute z-10 rounded-lg px-2 py-1 text-center text-sm whitespace-nowrap ${
                d === peak && d.value ? "font-semibold group-hover:bg-ink group-hover:text-paper" : "bg-ink text-paper opacity-0 group-hover:opacity-100 group-focus:opacity-100"
              }`}
              style={{ bottom: `calc(${(d.value / max) * 82}% + 4px)`, insetInlineStart: i < 2 ? 0 : undefined, insetInlineEnd: i >= days.length - 2 ? 0 : undefined }}
            >
              <span className="hidden group-hover:block group-focus:block">{d.long}</span>
              {d.text}
            </span>
          </li>
        ))}
      </ol>
      <div aria-hidden className="mt-2 flex gap-0.5 text-sm text-ink-soft sm:gap-1.5">
        {days.map((d, i) => (
          <span key={d.key} className="num min-w-0 flex-1 text-center whitespace-nowrap">
            {i % every === 0 ? d.short : ""}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Orders per weekday and hour. Darker means busier. */
export function HeatGrid({ rows, hours, cell, less, more }: { rows: { key: number; label: string }[]; hours: { hour: number; label: string }[]; cell: (dow: number, hour: number) => { n: number; title: string }; less: string; more: string }) {
  const max = Math.max(1, ...rows.flatMap((r) => hours.map((h) => cell(r.key, h.hour).n)));
  const tone = (share: number) => (share ? `color-mix(in oklab, var(--gs-olive) ${Math.round(18 + share * 82)}%, var(--gs-paper))` : "var(--gs-paper-deep)");
  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div className="grid min-w-[44rem] gap-0.5" style={{ gridTemplateColumns: `5.75rem repeat(${hours.length}, minmax(0, 1fr))` }}>
          {rows.map((r) => (
            <div key={r.key} className="contents">
              <span className="self-center text-sm">{r.label}</span>
              {hours.map((h) => {
                const c = cell(r.key, h.hour);
                return <span key={h.hour} title={c.title} className="h-7 rounded-sm" style={{ background: tone(c.n / max) }} />;
              })}
            </div>
          ))}
          <span />
          {hours.map((h, i) => (
            <span key={h.hour} className="num text-center text-xs text-ink-soft">
              {i % 3 === 0 ? h.label : ""}
            </span>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-3 flex items-center gap-1 text-sm text-ink-soft">
        <span className="me-1">{less}</span>
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <span key={v} className="h-3 w-6 rounded-sm" style={{ background: tone(v) }} />
        ))}
        <span className="ms-1">{more}</span>
      </div>
    </div>
  );
}
