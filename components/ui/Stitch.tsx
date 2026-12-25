import { DEER, SNOWFLAKE, stitchPath, stitchText, type Stitches } from "@/lib/brand/stitch";

/** Stitched artwork in the current text colour. Decorative unless a label is given. */
export function Stitch({ art, className = "", label, unit = false }: { art: Stitches | "deer" | "snowflake"; className?: string; label?: string; unit?: boolean }) {
  const a = art === "deer" ? DEER : art === "snowflake" ? SNOWFLAKE : art;
  return (
    <svg
      viewBox={`-0.3 -0.3 ${a.width + 0.6} ${a.height + 0.6}`}
      className={className}
      // With `unit`, one stitch is --st wide, so separate lines share the same stitch size.
      style={unit ? { width: `calc(var(--st) * ${a.width + 0.6})`, height: "auto" } : undefined}
      fill="none"
      stroke="currentColor"
      strokeWidth={0.4}
      strokeLinecap="round"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <path d={stitchPath(a.points)} />
    </svg>
  );
}

/**
 * Text sewn on the sleeve's grid. The real text stays in the page for screen readers and search;
 * anything that can't be sewn (an unknown Arabic phrase) falls back to bold type.
 */
export function StitchText({ text, className = "", fallbackClassName = "", unit = false }: { text: string; className?: string; fallbackClassName?: string; unit?: boolean }) {
  const art = stitchText(text);
  if (!art) return <span className={fallbackClassName}>{text}</span>;
  return (
    <>
      <span className="sr-only">{text}</span>
      <Stitch art={art} className={className} unit={unit} />
    </>
  );
}

/** One cross: a loyalty stamp. Sewn in thick yarn, or marked faintly where the next one goes. */
export function CrossMark({ on, className = "" }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeLinecap="round">
      {on ? (
        <path d="M4.5 4.5l15 15m0-15l-15 15" strokeWidth={6} />
      ) : (
        <path d="M4.5 4.5l15 15m0-15l-15 15" strokeWidth={1.4} strokeDasharray="1.2 3" opacity={0.7} />
      )}
    </svg>
  );
}
