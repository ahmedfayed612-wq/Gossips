import type { SceneConfig } from "@/lib/db/schema";

/**
 * Drawn still of the signature cup: on screen from the first paint, and the fallback for the 3D
 * scene (no WebGL, low-end device, Save-Data, reduced motion, slow connection). Same layering as
 * their real cups (docs/brand-reference/04): flat clear lid, optional cold foam, milky body,
 * optional base syrup, the printed logo and the raspberry handwritten line. Seasons theme it.
 */
const LOOKS = {
  latte: { body: "#D9B793", streak: "#6B3A1F", foam: null, base: null, ice: true },
  midnight_matcha: { body: "#F3EBE0", streak: null, foam: "#6E95DB", base: "#5E2B4C", ice: false },
} as const;

const CUP = "M66 108 L254 108 L230 414 Q160 424 90 414 Z";
// Inner liquid outline at a given height (the cup tapers from 92 at the top to 70 at the base).
const half = (y: number) => 92 - (22 * (y - 112)) / (412 - 112);
const band = (y1: number, y2: number) => `M${160 - half(y1)} ${y1} L${160 + half(y1)} ${y1} L${160 + half(y2)} ${y2} L${160 - half(y2)} ${y2} Z`;

export function CupStill({ scene, className = "", showCharm = true }: { scene: SceneConfig; className?: string; showCharm?: boolean }) {
  const look = LOOKS[scene.liquid] ?? LOOKS.latte;
  const id = `cs-${scene.liquid}`;
  const fl = 160 - half(176);
  const fr = 160 + half(176);
  return (
    <svg viewBox="0 0 320 440" className={className} role="img" aria-label="Iced latte in a clear Gossips cup">
      <defs>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <linearGradient id={`${id}-shade`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2B2522" stopOpacity="0.1" />
          <stop offset="0.3" stopColor="#2B2522" stopOpacity="0" />
          <stop offset="0.75" stopColor="#2B2522" stopOpacity="0" />
          <stop offset="1" stopColor="#2B2522" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <ellipse cx="164" cy="424" rx="98" ry="9" fill="#2B2522" opacity="0.13" filter={`url(#${id}-soft)`} />
      <path d={CUP} fill="#fff" opacity="0.4" />

      {/* liquid, filled close to the lid */}
      <path d={band(look.foam ? 172 : 122, 412)} fill={look.body} />
      {look.base && <path d={band(356, 412)} fill={look.base} />}
      {look.streak && (
        <g fill="none" stroke={look.streak} strokeLinecap="round" opacity="0.36">
          <path d="M86 236 C120 212 140 262 176 236 S226 214 238 246" strokeWidth="14" />
          <path d="M96 318 C130 300 156 338 196 314 S226 304 230 322" strokeWidth="10" />
          <path d="M120 386 C140 376 160 398 190 384" strokeWidth="8" />
        </g>
      )}
      {look.foam && (
        <path
          d={`M${160 - half(122)} 122 L${160 + half(122)} 122 L${fr} 176 Q${fr - 30} 190 ${fr - 60} 176 Q160 164 ${fl + 60} 176 Q${fl + 30} 190 ${fl} 176 Z`}
          fill={look.foam}
        />
      )}
      {look.ice && (
        <g fill="#fff" fillOpacity="0.5" stroke="#fff" strokeOpacity="0.85" strokeWidth="2">
          {[
            [84, 120, -12],
            [138, 114, 8],
            [192, 122, -4],
            [108, 166, 14],
            [168, 170, -10],
          ].map(([x, y, r], i) => (
            <rect key={i} x={x} y={y} width="50" height="44" rx="9" transform={`rotate(${r} ${x + 25} ${y + 22})`} />
          ))}
        </g>
      )}
      <path d={CUP} fill={`url(#${id}-shade)`} />

      {/* the print on their cups */}
      <text x="160" y="292" textAnchor="middle" fill="#fff" opacity="0.9" style={{ fontFamily: "var(--font-display)", fontSize: 30, letterSpacing: "0.04em" }}>
        GO&amp;SIPS
      </text>
      <path d="M112 320 c8 -12 16 10 24 -1 s16 -13 23 -1 c5 7 13 8 20 -3 s13 -9 20 1 c4 5 9 6 13 0" fill="none" stroke="#CD4A69" strokeWidth="4" strokeLinecap="round" />

      {/* condensation and highlight */}
      {Array.from({ length: 22 }, (_, i) => (
        <circle key={i} cx={84 + ((i * 53) % 150)} cy={140 + ((i * 97) % 250)} r={1.2 + (i % 3) * 0.8} fill="#fff" opacity="0.55" />
      ))}
      <path d="M80 126 L100 396" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity="0.5" />
      <path d={CUP} fill="none" stroke="#2B2522" strokeOpacity="0.28" strokeWidth="2" strokeLinejoin="round" />

      {/* flat lid with raised rim and sip opening */}
      <rect x="56" y="92" width="208" height="20" rx="8" fill="#fff" fillOpacity="0.72" stroke="#2B2522" strokeOpacity="0.28" strokeWidth="2" />
      <path d="M66 98 L254 98" stroke="#fff" strokeWidth="3" opacity="0.8" />
      <ellipse cx="200" cy="92.5" rx="18" ry="5" fill="#fff" stroke="#2B2522" strokeOpacity="0.28" strokeWidth="1.6" />

      {showCharm && scene.lidCharm === "pumpkin" && (
        <g transform="translate(104 58)">
          <ellipse cx="16" cy="20" rx="18" ry="15" fill="#E2702A" />
          <ellipse cx="16" cy="20" rx="8" ry="15" fill="#F08A3C" />
          <path d="M16 6 q2 -7 7 -7" stroke="#4E7A3A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {showCharm && scene.lidCharm === "lantern" && (
        <g transform="translate(104 48)">
          <path d="M6 14 L24 14 L28 40 L2 40 Z" fill="#C9A227" />
          <path d="M10 14 L15 4 L20 14 Z" fill="#B08A1C" />
          <rect x="9" y="19" width="12" height="15" rx="2" fill="#F6DE8A" />
        </g>
      )}
    </svg>
  );
}
