/**
 * The Gossips bird: sunglasses, umbrella, iced drink. Line drawing, currentColor.
 * TODO(gossips): replace with the official mascot vector; this is a clean stand-in drawn
 * to match the logo's line style, used for loader, empty states, order status and loyalty.
 */
export type MascotMood = "idle" | "placed" | "preparing" | "ready" | "done" | "sad";

export function Mascot({ mood = "idle", className = "", title }: { mood?: MascotMood; className?: string; title?: string }) {
  const umbrellaOpen = mood !== "preparing";
  return (
    <svg viewBox="0 0 140 140" className={className} role="img" aria-label={title ?? "Gossips bird"} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      {/* umbrella */}
      {umbrellaOpen ? (
        <g>
          <path d="M38 40 Q78 0 118 40" />
          <path d="M38 40 Q48 33 58 40 Q68 33 78 40 Q88 33 98 40 Q108 33 118 40" />
          <path d="M78 12 Q70 24 68 40 M78 12 Q86 24 88 40 M78 12 Q58 22 48 38 M78 12 Q98 22 108 38" />
          <path d="M78 8 L78 12" />
          <path d="M78 40 L84 86" />
          <path d="M84 86 q1 6 -4 6" />
        </g>
      ) : (
        <g>
          <path d="M104 26 L86 86" />
          <path d="M104 26 Q96 36 92 52 Q100 44 104 26 Z" />
        </g>
      )}
      {/* body */}
      <path d="M44 84 C44 64 58 54 74 55 C92 56 102 70 99 86 C96 102 82 110 67 108 C54 106 44 97 44 84 Z" fill="var(--gs-paper)" />
      {/* sunglasses */}
      <path d="M64 70 h9 a1 1 0 0 1 1 1 v3 a5 5 0 0 1 -5 5 h-1 a5 5 0 0 1 -5 -5 v-3 a1 1 0 0 1 1 -1 Z" fill="currentColor" />
      <path d="M79 70 h9 a1 1 0 0 1 1 1 v3 a5 5 0 0 1 -5 5 h-1 a5 5 0 0 1 -5 -5 v-3 a1 1 0 0 1 1 -1 Z" fill="currentColor" />
      <path d="M74 72 h5" />
      {/* beak */}
      <path d="M97 78 L109 82 L97 86" />
      {/* wing holding umbrella */}
      <path d="M78 92 Q84 88 84 84" />
      {/* drink in the other wing */}
      <g>
        <path d="M24 76 L38 76 L36 100 L26 100 Z" fill="var(--gs-paper)" />
        <path d="M23 76 h16" />
        <path d="M33 76 L37 64" />
        <path d="M26.5 86 h10" strokeWidth={1.6} />
        <path d="M38 90 Q44 92 48 88" />
        {mood === "preparing" && <path d="M28 70 q-3 -4 0 -8 M33 68 q-3 -4 0 -8" strokeWidth={1.6} />}
      </g>
      {/* legs */}
      <path d="M62 108 L60 122 M60 122 h-5 M72 108 L74 122 M74 122 h5" />
      {/* ready sparkle */}
      {mood === "ready" && <path d="M118 62 v10 M113 67 h10 M20 48 v8 M16 52 h8" strokeWidth={1.8} />}
      {mood === "sad" && <path d="M86 96 q-6 -4 -12 0" />}
    </svg>
  );
}
