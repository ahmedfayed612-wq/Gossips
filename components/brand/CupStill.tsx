import type { SceneConfig } from "@/lib/db/schema";

/**
 * Designed still of the signature iced latte: the fallback for the 3D scene
 * (no WebGL, low-end device, Save-Data, reduced motion, slow connection).
 * Same config as the 3D scene, so seasons theme both.
 */
export function CupStill({ scene, className = "", showCharm = true }: { scene: SceneConfig; className?: string; showCharm?: boolean }) {
  const matcha = scene.liquid === "midnight_matcha";
  const top = matcha ? "#6F9BD8" : "#EFE5D7";
  const mid = matcha ? "#9DB8E6" : "#D9B48C";
  const base = matcha ? "#5B3B6E" : "#6B3E26";
  return (
    <svg viewBox="0 0 320 440" className={className} role="img" aria-label="Iced latte in a clear Gossips cup">
      <defs>
        <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="0.45" stopColor={top} />
          <stop offset="0.7" stopColor={mid} />
          <stop offset="1" stopColor={base} />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.18" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="0.8" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.4" />
        </linearGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <clipPath id="cupClip">
          <path d="M70 120 L250 120 L228 410 Q160 420 92 410 Z" />
        </clipPath>
      </defs>
      {/* soft daylight shadow */}
      <ellipse cx="166" cy="418" rx="96" ry="10" fill="#2B2522" opacity="0.12" filter="url(#soft)" />
      <g clipPath="url(#cupClip)">
        <rect x="60" y="150" width="200" height="270" fill="url(#liq)" />
        {/* espresso marbling */}
        <path d="M80 300 C120 270 140 330 180 300 C210 280 230 320 250 300 L250 420 L70 420 Z" fill={mid} opacity="0.7" />
        <path d="M70 250 C110 236 120 270 150 262 C185 252 200 228 250 244" stroke={base} strokeWidth="10" fill="none" opacity="0.18" strokeLinecap="round" />
        <path d="M90 330 C130 318 150 350 200 336" stroke={base} strokeWidth="14" fill="none" opacity="0.22" strokeLinecap="round" />
        {/* ice */}
        {[
          [96, 150, -12],
          [150, 140, 8],
          [196, 156, -4],
          [120, 196, 14],
          [178, 204, -10],
        ].map(([x, y, r], i) => (
          <rect key={i} x={x} y={y} width="44" height="40" rx="8" transform={`rotate(${r} ${x + 22} ${y + 20})`} fill="#ffffff" opacity="0.45" stroke="#ffffff" strokeOpacity="0.7" />
        ))}
        {/* condensation */}
        {Array.from({ length: 26 }, (_, i) => (
          <circle key={i} cx={82 + ((i * 53) % 150)} cy={150 + ((i * 97) % 240)} r={1 + (i % 3) * 0.7} fill="#ffffff" opacity="0.5" />
        ))}
      </g>
      {/* cup */}
      <path d="M70 120 L250 120 L228 410 Q160 420 92 410 Z" fill="url(#glass)" stroke="#2B2522" strokeOpacity="0.25" strokeWidth="1.5" />
      {/* etched logo */}
      <text x="160" y="268" textAnchor="middle" fill="#ffffff" opacity="0.75" style={{ fontFamily: "var(--font-display)", fontSize: 26, letterSpacing: "0.06em" }}>
        GO&amp;SIPS
      </text>
      {/* lid */}
      <path d="M58 122 Q160 104 262 122 L262 112 Q160 70 58 112 Z" fill="#ffffff" opacity="0.5" stroke="#2B2522" strokeOpacity="0.25" />
      <path d="M140 92 Q160 86 180 92" stroke="#2B2522" strokeOpacity="0.3" fill="none" strokeWidth="2" />
      {/* straw */}
      <path d="M176 96 L204 8" stroke="#2B2522" strokeWidth="10" strokeLinecap="round" />
      {/* seasonal charm */}
      {showCharm && scene.lidCharm === "pumpkin" && (
        <g transform="translate(104 78)">
          <ellipse cx="14" cy="16" rx="15" ry="12" fill="#E2702A" />
          <ellipse cx="14" cy="16" rx="7" ry="12" fill="#F08A3C" />
          <path d="M14 4 q2 -6 6 -6" stroke="#4E7A3A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {showCharm && scene.lidCharm === "lantern" && (
        <g transform="translate(104 64)">
          <path d="M6 14 L24 14 L28 34 L2 34 Z" fill="#C9A227" />
          <path d="M10 14 L15 4 L20 14 Z" fill="#B08A1C" />
          <rect x="9" y="18" width="12" height="12" rx="2" fill="#F6DE8A" />
        </g>
      )}
    </svg>
  );
}
