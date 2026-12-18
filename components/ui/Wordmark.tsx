/**
 * GO&SIPS wordmark.
 * TODO(gossips): replace with the official vector. This is a typeset stand-in using the
 * display token (wide geometric), sized small on purpose: small logo, big margins.
 */
export function Wordmark({ className = "", arabic = false, title = "GO&SIPS" }: { className?: string; arabic?: boolean; title?: string }) {
  return (
    <svg viewBox={arabic ? "0 0 300 96" : "0 0 300 56"} className={className} role="img" aria-label={title} fill="currentColor">
      <text
        x="150"
        y="42"
        textAnchor="middle"
        style={{ fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 46, letterSpacing: "0.04em" }}
      >
        GO&amp;SIPS
      </text>
      {arabic && (
        <text x="150" y="86" textAnchor="middle" direction="rtl" style={{ fontFamily: "var(--font-ui-arabic)", fontWeight: 300, fontSize: 30, letterSpacing: "0.02em" }}>
          جوسيبس
        </text>
      )}
    </svg>
  );
}
