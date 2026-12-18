/** The four-corner micro-copy frame from their "GO FAST. SIP SLOW." poster. */
export function FourCorners({ corners, className = "" }: { corners: readonly string[]; className?: string }) {
  const [a, b, c, d] = corners;
  const cell = "micro max-w-[42%] whitespace-pre-line";
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden>
      <p className={`${cell} absolute start-5 top-5`}>{a?.replaceAll(" / ", " /\n")}</p>
      <p className={`${cell} absolute end-5 top-5 text-end`}>{b?.replaceAll(" / ", " /\n")}</p>
      <p className={`${cell} absolute start-5 bottom-5`}>{c?.replaceAll(" / ", " /\n")}</p>
      <p className={`${cell} absolute end-5 bottom-5 text-end`}>{d?.replaceAll(" / ", " /\n")}</p>
    </div>
  );
}
