import { recipeFor, type Recipe } from "./cup-recipes";

/**
 * A small flat drawing of the item, used wherever there is no photo yet: the Gossips clear cup
 * for drinks, a plate for pastries. Hook-free and clip-free so it renders on the server and the
 * client alike. Decorative: the item name is always shown next to it.
 */
const CX = 32;
const TOP = 20;
const BOTTOM = 74;
const half = (y: number) => 19 - (5 * (y - TOP)) / (BOTTOM - TOP) - 0.9;
const band = (y1: number, y2: number) =>
  `M${CX - half(y1)} ${y1} L${CX + half(y1)} ${y1} L${CX + half(y2)} ${y2} L${CX - half(y2)} ${y2} Z`;
/** Foam layer with a soft wavy underside, where cold foam settles into the milk. */
const foam = (y1: number, y2: number) => {
  const l = CX - half(y2);
  const r = CX + half(y2);
  const w = (r - l) / 3;
  return `M${CX - half(y1)} ${y1} L${CX + half(y1)} ${y1} L${r} ${y2} Q${r - w / 2} ${y2 + 2.4} ${r - w} ${y2} Q${r - 1.5 * w} ${y2 - 2} ${r - 2 * w} ${y2} Q${l + w / 2} ${y2 + 2.4} ${l} ${y2} Z`;
};
const CUP = `M13 ${TOP} L51 ${TOP} L46 ${BOTTOM} Q32 ${BOTTOM + 1.6} 18 ${BOTTOM} Z`;
const INK = "#2B2522";
const RASPBERRY = "#CD4A69";

function ClearCup({ children, straw = false }: { children: React.ReactNode; straw?: boolean }) {
  return (
    <>
      <ellipse cx="32" cy="76.5" rx="15" ry="1.6" fill={INK} opacity="0.1" />
      <path d={CUP} fill="#fff" opacity="0.35" />
      {children}
      {/* printed logo and the raspberry handwritten line, as on their cups */}
      <text x="32" y="56.5" textAnchor="middle" fill="#fff" opacity="0.85" style={{ fontFamily: "var(--font-display)", fontSize: 5.2, letterSpacing: "0.04em" }}>
        GO&amp;SIPS
      </text>
      <path d="M22.5 61 c1.6 -2.4 3.2 2 4.8 -0.2 s3.2 -2.6 4.6 -0.2 c1 1.4 2.6 1.6 4 -0.6 s2.6 -1.8 4 0.2" fill="none" stroke={RASPBERRY} strokeWidth="1" strokeLinecap="round" />
      <path d="M15.4 24 L19 70" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d={CUP} fill="none" stroke={INK} strokeOpacity="0.32" strokeWidth="0.9" strokeLinejoin="round" />
      {straw && <path d="M37 17 L43 3" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />}
      {/* flat lid with a sip opening */}
      <rect x="11" y="15.5" width="42" height="5" rx="2" fill="#fff" fillOpacity="0.75" stroke={INK} strokeOpacity="0.32" strokeWidth="0.9" />
      <ellipse cx="38" cy="15.6" rx="3.4" ry="1.1" fill="#fff" stroke={INK} strokeOpacity="0.32" strokeWidth="0.7" />
    </>
  );
}

function Iced({ r }: { r: Extract<Recipe, { kind: "iced" }> }) {
  const foamEnd = r.foam ? 32 : 23;
  const baseStart = r.base ? 65 : 73.4;
  return (
    <ClearCup>
      <path d={band(foamEnd - 1, 73.4)} fill={r.body} />
      {r.base && <path d={band(baseStart, 73.4)} fill={r.base} />}
      {r.streak && (
        <g fill="none" stroke={r.streak} strokeLinecap="round" opacity="0.5">
          <path d="M19 45 C24 41 28 49 33 45 S41 40 45 46" strokeWidth="2.2" />
          <path d="M21 63 C26 60 31 66 36 62" strokeWidth="1.6" />
        </g>
      )}
      {r.foam ? (
        <path d={foam(23, foamEnd)} fill={r.foam} />
      ) : (
        <g fill="#fff" fillOpacity="0.5" stroke="#fff" strokeOpacity="0.85" strokeWidth="0.6">
          <rect x="17" y="24" width="10" height="9" rx="2" transform="rotate(-10 22 28)" />
          <rect x="28" y="23" width="10" height="9" rx="2" transform="rotate(8 33 27)" />
          <rect x="38" y="25" width="9" height="9" rx="2" transform="rotate(-4 42 29)" />
          <rect x="23" y="32" width="9" height="8" rx="2" transform="rotate(14 27 36)" />
        </g>
      )}
    </ClearCup>
  );
}

function Juice({ body }: { body: string }) {
  return (
    <ClearCup straw>
      <path d={band(24, 73.4)} fill={body} />
      <g fill="#fff" opacity="0.35">
        <circle cx="24" cy="34" r="1" />
        <circle cx="38" cy="30" r="0.8" />
        <circle cx="30" cy="42" r="0.9" />
        <circle cx="41" cy="47" r="0.7" />
        <circle cx="22" cy="49" r="0.8" />
      </g>
    </ClearCup>
  );
}

function Hot({ small }: { small?: boolean }) {
  return (
    <g transform={small ? "translate(8 16) scale(0.75)" : undefined}>
      <ellipse cx="32" cy="76.5" rx="15" ry="1.6" fill={INK} opacity="0.1" />
      <path d="M15 24 L49 24 L45 74 Q32 75.6 19 74 Z" fill="#FBF7F2" stroke={INK} strokeOpacity="0.32" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M16.3 42 L47.7 42 L46.6 57 L17.4 57 Z" fill="#EAB3BB" />
      <text x="32" y="51.8" textAnchor="middle" fill="#fff" style={{ fontFamily: "var(--font-display)", fontSize: 5.2, letterSpacing: "0.04em" }}>
        GO&amp;SIPS
      </text>
      <rect x="13" y="18" width="38" height="6.5" rx="2.5" fill="#EAD5D3" stroke={INK} strokeOpacity="0.32" strokeWidth="0.9" />
      <path d="M22 18 Q32 13 42 18" fill="#EAD5D3" stroke={INK} strokeOpacity="0.32" strokeWidth="0.9" />
      <g fill="none" stroke={INK} strokeOpacity="0.28" strokeWidth="1" strokeLinecap="round">
        <path d="M27 10 c-2 -2.5 2 -4 0 -7" />
        <path d="M34 10 c-2 -2.5 2 -4 0 -7" />
      </g>
    </g>
  );
}

function Plate() {
  return (
    <>
      <ellipse cx="32" cy="64" rx="27" ry="7.5" fill="#FBF7F2" stroke={INK} strokeOpacity="0.18" strokeWidth="0.9" />
      <ellipse cx="32" cy="63" rx="19" ry="4.5" fill="none" stroke={INK} strokeOpacity="0.1" strokeWidth="0.8" />
    </>
  );
}

function Croissant({ filling }: { filling?: string }) {
  return (
    <>
      <Plate />
      <path d="M9 58 Q12 36 32 33 Q52 36 55 58 Q47 52.5 32 53.5 Q17 52.5 9 58 Z" fill="#D9A55B" stroke="#A9763A" strokeWidth="0.9" strokeLinejoin="round" />
      <g fill="none" stroke="#A9763A" strokeWidth="1" strokeLinecap="round" opacity="0.85">
        <path d="M19 40 L23.5 53" />
        <path d="M32 33.5 V53.5" />
        <path d="M45 40 L40.5 53" />
      </g>
      <path d="M14 46 Q18 41 21 38" fill="none" stroke="#F3D7A2" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
      {filling && <path d="M17 54 Q32 59.5 47 54 Q32 56.8 17 54 Z" fill={filling} stroke={INK} strokeOpacity="0.15" strokeWidth="0.6" />}
    </>
  );
}

function Cake({ layers, top }: { layers: [string, string]; top: string }) {
  return (
    <>
      <Plate />
      <rect x="15" y="44" width="34" height="9" fill={layers[0]} />
      <rect x="15" y="52.6" width="34" height="2.6" fill="#FAF6EE" />
      <rect x="15" y="55" width="34" height="7.5" rx="1" fill={layers[1]} />
      <path d="M15 37 Q15 35 17 35 L47 35 Q49 35 49 37 L49 44 L45 44 Q44 47.5 43 44 L33 44 Q32 48 31 44 L22 44 Q21 46.5 20 44 L15 44 Z" fill={top} />
      <rect x="15" y="35" width="34" height="27.5" rx="1.5" fill="none" stroke={INK} strokeOpacity="0.22" strokeWidth="0.9" />
    </>
  );
}

function Cookie() {
  return (
    <>
      <Plate />
      <circle cx="32" cy="48" r="16" fill="#C99560" stroke="#A97640" strokeWidth="1" />
      <g fill="#4A2C20">
        <rect x="24" y="41" width="4" height="3.2" rx="1.2" transform="rotate(-15 26 42)" />
        <rect x="35" y="39" width="3.6" height="3" rx="1.2" transform="rotate(20 37 40)" />
        <rect x="30" y="49" width="4" height="3.2" rx="1.2" transform="rotate(8 32 50)" />
        <rect x="39" y="50" width="3.4" height="2.8" rx="1.2" />
        <rect x="23" y="52" width="3.2" height="2.8" rx="1.2" transform="rotate(-25 24 53)" />
      </g>
      <path d="M22 39 Q26 35 31 34.5" fill="none" stroke="#E2B987" strokeWidth="1.4" strokeLinecap="round" />
    </>
  );
}

export function DrinkCup({ item, className = "" }: { item: { slug?: string; nameEn: string; isDrink: boolean }; className?: string }) {
  const r = recipeFor(item);
  return (
    // Food sits on a plate in the lower half of the drawing: frame it tighter so it fills the tile like the cups do.
    <svg viewBox={r.kind === "croissant" || r.kind === "cake" || r.kind === "cookie" ? "3 24 58 52" : "0 0 64 80"} className={className} aria-hidden focusable="false">
      {r.kind === "iced" && <Iced r={r} />}
      {r.kind === "juice" && <Juice body={r.body} />}
      {r.kind === "hot" && <Hot small={r.small} />}
      {r.kind === "croissant" && <Croissant filling={r.filling} />}
      {r.kind === "cake" && <Cake layers={r.layers} top={r.top} />}
      {r.kind === "cookie" && <Cookie />}
    </svg>
  );
}
