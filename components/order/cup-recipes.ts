/**
 * How each menu item is drawn when it has no photo yet. Drinks follow the Gossips cup seen in
 * docs/brand-reference/04: flat clear lid, a coloured cold-foam layer on top, a milky body,
 * a syrup at the base, the printed logo and a raspberry handwritten line on the cup.
 * Colours are drawing colours only, never text.
 */
export const LIQUID = {
  milk: "#F3EBE0",
  latte: "#D2AA82",
  coffee: "#5E3824",
  americano: "#4A2B1D",
  caramel: "#C98A4B",
  condensed: "#E6CCA6",
  matcha: "#93A866",
  pistachio: "#B9C383",
  redVelvet: "#A8344C",
  whiteMocha: "#F1E5D2",
  cocoa: "#7A5039",
  blueFoam: "#6E95DB",
  berry: "#5E2B4C",
  pumpkin: "#D08A52",
  mango: "#F2AE3D",
  guava: "#EC9C9B",
  strawberry: "#D84B63",
  orange: "#F29A3A",
  dough: "#D9A55B",
  cheese: "#F1CF72",
  turkey: "#C9786C",
  pastrami: "#A94A42",
  labneh: "#FAF6EE",
  chocolate: "#4A2C20",
} as const;

export type Recipe =
  | { kind: "iced"; foam?: string; body: string; base?: string; streak?: string }
  | { kind: "hot"; small?: boolean }
  | { kind: "juice"; body: string }
  | { kind: "croissant"; filling?: string }
  | { kind: "cake"; layers: [string, string]; top: string }
  | { kind: "cookie" };

const L = LIQUID;

const BY_SLUG: Record<string, Recipe> = {
  "ice-americano": { kind: "iced", body: L.americano },
  "ice-latte": { kind: "iced", body: L.latte, streak: L.coffee },
  "ice-spanish": { kind: "iced", body: L.latte, streak: L.coffee, base: L.condensed },
  "ice-salted-caramel": { kind: "iced", body: L.latte, streak: L.coffee, base: L.caramel },
  "ice-gossips-coffee": { kind: "iced", foam: L.milk, body: L.latte, streak: L.coffee },
  "ice-pistachio-latte": { kind: "iced", foam: L.pistachio, body: L.milk, streak: L.coffee },
  "ice-white-mocha": { kind: "iced", body: L.whiteMocha, streak: L.coffee },
  "red-velvet-coffee": { kind: "iced", foam: L.milk, body: L.latte, base: L.redVelvet },
  "ice-matcha": { kind: "iced", foam: L.matcha, body: L.milk },
  "pumpkin-pie-latte": { kind: "iced", foam: L.pumpkin, body: L.latte, streak: L.coffee },
  "cinnamon-latte": { kind: "iced", foam: L.cocoa, body: L.milk, streak: L.coffee },
  "midnight-matcha": { kind: "iced", foam: L.blueFoam, body: L.milk, base: L.berry },
  espresso: { kind: "hot", small: true },
  americano: { kind: "hot" },
  mango: { kind: "juice", body: L.mango },
  guava: { kind: "juice", body: L.guava },
  strawberry: { kind: "juice", body: L.strawberry },
  orange: { kind: "juice", body: L.orange },
  "plain-croissant": { kind: "croissant" },
  "mix-cheese-croissant": { kind: "croissant", filling: L.cheese },
  "smoked-turkey-croissant": { kind: "croissant", filling: L.turkey },
  "kiri-pastrami-croissant": { kind: "croissant", filling: L.pastrami },
  "labneh-croissant": { kind: "croissant", filling: L.labneh },
  "nutella-croissant": { kind: "croissant", filling: L.chocolate },
  "pistachio-croissant": { kind: "croissant", filling: L.pistachio },
  "cookies-classic": { kind: "cookie" },
  "red-velvet-cake": { kind: "cake", layers: [L.redVelvet, L.redVelvet], top: L.labneh },
  "tiramisu-cake": { kind: "cake", layers: [L.latte, L.cocoa], top: L.cocoa },
  "triple-chocolate": { kind: "cake", layers: [L.chocolate, L.coffee], top: L.chocolate },
};

/** Items added later from the dashboard get a sensible drawing from their name. */
export function recipeFor(item: { slug?: string; nameEn: string; isDrink: boolean }): Recipe {
  if (item.slug && BY_SLUG[item.slug]) return BY_SLUG[item.slug];
  const n = item.nameEn.toLowerCase();
  if (!item.isDrink) {
    if (n.includes("croissant")) return { kind: "croissant" };
    if (n.includes("cookie")) return { kind: "cookie" };
    return { kind: "cake", layers: [L.latte, L.cocoa], top: L.labneh };
  }
  if (n.includes("matcha")) return { kind: "iced", foam: L.matcha, body: L.milk };
  if (n.includes("espresso") || (n.includes("americano") && !n.includes("ice"))) return { kind: "hot" };
  if (/mango|guava|orange|strawberry|lemon|juice/.test(n)) return { kind: "juice", body: L.orange };
  return { kind: "iced", body: L.latte, streak: L.coffee };
}
