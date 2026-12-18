/**
 * NEEDS HUMAN REVIEW: money math. Pure, integer piasters only.
 * The server always recalculates from DB prices; client prices are never trusted.
 */
export type CatalogModifier = {
  id: string;
  groupId: string;
  nameAr: string;
  nameEn: string;
  priceDeltaPiasters: number;
};
export type CatalogGroup = { id: string; nameAr: string; nameEn: string; minSelect: number; maxSelect: number };
export type CatalogItem = {
  id: string;
  nameAr: string;
  nameEn: string;
  pricePiasters: number;
  soldOut: boolean;
  active: boolean;
  isDrink: boolean;
  isSeasonal: boolean;
  groups: CatalogGroup[];
  modifiers: CatalogModifier[];
};
export type CartLineInput = { itemId: string; quantity: number; modifierIds: string[]; notes?: string };
export type Promo =
  | { kind: "percent"; value: number; minOrderPiasters: number }
  | { kind: "fixed"; value: number; minOrderPiasters: number }
  | { kind: "perk"; value: 0; minOrderPiasters: number };

export type PricedLine = {
  itemId: string;
  nameAr: string;
  nameEn: string;
  quantity: number;
  unitPricePiasters: number;
  lineTotalPiasters: number;
  isDrink: boolean;
  isSeasonal: boolean;
  notes: string;
  modifiers: (CatalogModifier & { groupNameAr: string; groupNameEn: string })[];
};

export type PricingErrorCode =
  | "empty_cart"
  | "unknown_item"
  | "sold_out"
  | "invalid_modifier"
  | "modifier_required"
  | "too_many_modifiers"
  | "bad_quantity"
  | "min_order";

export class PricingError extends Error {
  constructor(public code: PricingErrorCode, public detail = "") {
    super(`${code}${detail ? `: ${detail}` : ""}`);
  }
}

export const MAX_QTY = 20;
export const MAX_LINES = 30;

export function priceLine(line: CartLineInput, item: CatalogItem | undefined): PricedLine {
  if (!item || !item.active) throw new PricingError("unknown_item", line.itemId);
  if (item.soldOut) throw new PricingError("sold_out", item.id);
  if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_QTY) {
    throw new PricingError("bad_quantity", item.id);
  }
  const uniqueIds = [...new Set(line.modifierIds)];
  const chosen = uniqueIds.map((id) => {
    const m = item.modifiers.find((x) => x.id === id);
    if (!m) throw new PricingError("invalid_modifier", id);
    return m;
  });
  for (const g of item.groups) {
    const n = chosen.filter((m) => m.groupId === g.id).length;
    if (n < g.minSelect) throw new PricingError("modifier_required", g.id);
    if (n > g.maxSelect) throw new PricingError("too_many_modifiers", g.id);
  }
  const unit = item.pricePiasters + chosen.reduce((sum, m) => sum + m.priceDeltaPiasters, 0);
  return {
    itemId: item.id,
    nameAr: item.nameAr,
    nameEn: item.nameEn,
    quantity: line.quantity,
    unitPricePiasters: unit,
    lineTotalPiasters: unit * line.quantity,
    isDrink: item.isDrink,
    isSeasonal: item.isSeasonal,
    notes: (line.notes ?? "").slice(0, 200),
    modifiers: chosen.map((m) => {
      const g = item.groups.find((x) => x.id === m.groupId)!;
      return { ...m, groupNameAr: g.nameAr, groupNameEn: g.nameEn };
    }),
  };
}

export function discountFor(subtotal: number, promo: Promo | null): number {
  if (!promo || subtotal < promo.minOrderPiasters) return 0;
  if (promo.kind === "percent") return Math.min(subtotal, Math.floor((subtotal * promo.value) / 10000));
  if (promo.kind === "fixed") return Math.min(subtotal, promo.value);
  return 0;
}

export function priceCart(
  lines: CartLineInput[],
  catalog: Map<string, CatalogItem>,
  opts: { promo?: Promo | null; deliveryFeePiasters?: number; minOrderPiasters?: number; serviceChargeBps?: number } = {},
) {
  if (!lines.length || lines.length > MAX_LINES) throw new PricingError("empty_cart");
  const priced = lines.map((l) => priceLine(l, catalog.get(l.itemId)));
  const subtotal = priced.reduce((s, l) => s + l.lineTotalPiasters, 0);
  if (opts.minOrderPiasters && subtotal < opts.minOrderPiasters) {
    throw new PricingError("min_order", String(opts.minOrderPiasters));
  }
  const discount = discountFor(subtotal, opts.promo ?? null);
  const deliveryFee = opts.deliveryFeePiasters ?? 0;
  const serviceCharge = Math.floor(((subtotal - discount) * (opts.serviceChargeBps ?? 0)) / 10000);
  const total = subtotal - discount + deliveryFee + serviceCharge;
  return {
    lines: priced,
    subtotalPiasters: subtotal,
    discountPiasters: discount,
    deliveryFeePiasters: deliveryFee,
    serviceChargePiasters: serviceCharge,
    totalPiasters: total,
    drinkCount: priced.filter((l) => l.isDrink).reduce((s, l) => s + l.quantity, 0),
    seasonalCount: priced.filter((l) => l.isSeasonal).reduce((s, l) => s + l.quantity, 0),
  };
}
