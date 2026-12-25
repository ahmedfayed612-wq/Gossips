import type { CartLine } from "@/lib/client/cart";
import type { CatalogItem } from "@/lib/orders/pricing";

/** Display-only line total. The server recalculates everything from DB prices. */
export function lineTotal(line: CartLine, item: CatalogItem | undefined): number {
  if (!item) return 0;
  const unit = item.pricePiasters + item.modifiers.filter((m) => line.modifierIds.includes(m.id)).reduce((s, m) => s + m.priceDeltaPiasters, 0);
  return unit * line.quantity;
}

export function lineSummary(line: CartLine, item: CatalogItem | undefined, ar: boolean, defaults: string[] = []): string {
  if (!item) return "";
  return item.modifiers
    .filter((m) => line.modifierIds.includes(m.id) && !defaults.includes(m.id))
    .map((m) => (ar ? m.nameAr : m.nameEn))
    .join(ar ? "، " : ", ");
}
