import { describe, expect, it } from "vitest";
import { PricingError, discountFor, priceCart, type CatalogItem } from "@/lib/orders/pricing";

const size = { id: "g-size", nameAr: "الحجم", nameEn: "Size", minSelect: 1, maxSelect: 1 };
const shot = { id: "g-shot", nameAr: "شوت", nameEn: "Shot", minSelect: 0, maxSelect: 1 };
const latte: CatalogItem = {
  id: "latte",
  nameAr: "لاتيه",
  nameEn: "Latte",
  pricePiasters: 8500,
  soldOut: false,
  active: true,
  isDrink: true,
  isSeasonal: false,
  groups: [size, shot],
  modifiers: [
    { id: "regular", groupId: "g-size", nameAr: "عادي", nameEn: "Regular", priceDeltaPiasters: 0 },
    { id: "large", groupId: "g-size", nameAr: "كبير", nameEn: "Large", priceDeltaPiasters: 1500 },
    { id: "shot", groupId: "g-shot", nameAr: "شوت", nameEn: "Shot", priceDeltaPiasters: 2000 },
  ],
};
const croissant: CatalogItem = { ...latte, id: "croissant", pricePiasters: 5500, isDrink: false, groups: [], modifiers: [] };
const catalog = new Map([
  [latte.id, latte],
  [croissant.id, croissant],
]);

describe("server-side pricing (money math)", () => {
  it("prices lines from catalog prices with modifiers, in integer piasters", () => {
    const r = priceCart(
      [
        { itemId: "latte", quantity: 2, modifierIds: ["large", "shot"] },
        { itemId: "croissant", quantity: 1, modifierIds: [] },
      ],
      catalog,
    );
    expect(r.lines[0].unitPricePiasters).toBe(8500 + 1500 + 2000);
    expect(r.subtotalPiasters).toBe(2 * 12000 + 5500);
    expect(r.totalPiasters).toBe(29500);
    expect(r.drinkCount).toBe(2);
    expect(Number.isInteger(r.totalPiasters)).toBe(true);
  });

  it("ignores anything the client might claim about prices (only ids and quantities are inputs)", () => {
    const tampered = { itemId: "latte", quantity: 1, modifierIds: ["regular"], pricePiasters: 1, unitPrice: 1 } as never;
    expect(priceCart([tampered], catalog).totalPiasters).toBe(8500);
  });

  it("rejects missing required modifiers, too many, foreign modifiers, duplicates count once", () => {
    expect(() => priceCart([{ itemId: "latte", quantity: 1, modifierIds: [] }], catalog)).toThrow(PricingError);
    expect(() => priceCart([{ itemId: "latte", quantity: 1, modifierIds: ["regular", "large"] }], catalog)).toThrow(/too_many/);
    expect(() => priceCart([{ itemId: "croissant", quantity: 1, modifierIds: ["shot"] }], catalog)).toThrow(/invalid_modifier/);
    expect(priceCart([{ itemId: "latte", quantity: 1, modifierIds: ["regular", "shot", "shot"] }], catalog).totalPiasters).toBe(10500);
  });

  it("rejects unknown, sold-out items and bad quantities", () => {
    expect(() => priceCart([{ itemId: "nope", quantity: 1, modifierIds: [] }], catalog)).toThrow(/unknown_item/);
    const sold = new Map(catalog).set("croissant", { ...croissant, soldOut: true });
    expect(() => priceCart([{ itemId: "croissant", quantity: 1, modifierIds: [] }], sold)).toThrow(/sold_out/);
    for (const q of [0, -1, 21, 1.5]) expect(() => priceCart([{ itemId: "croissant", quantity: q, modifierIds: [] }], catalog)).toThrow(/bad_quantity/);
    expect(() => priceCart([], catalog)).toThrow(/empty_cart/);
  });

  it("applies promo codes, delivery fees, minimum order", () => {
    expect(discountFor(10000, { kind: "percent", value: 1000, minOrderPiasters: 0 })).toBe(1000);
    expect(discountFor(999, { kind: "percent", value: 1000, minOrderPiasters: 0 })).toBe(99); // floor, never rounds up
    expect(discountFor(5000, { kind: "fixed", value: 9000, minOrderPiasters: 0 })).toBe(5000); // never negative
    expect(discountFor(5000, { kind: "percent", value: 1000, minOrderPiasters: 10000 })).toBe(0);
    expect(discountFor(5000, { kind: "perk", value: 0, minOrderPiasters: 0 })).toBe(0);
    const r = priceCart([{ itemId: "croissant", quantity: 3, modifierIds: [] }], catalog, {
      promo: { kind: "percent", value: 1000, minOrderPiasters: 0 },
      deliveryFeePiasters: 2500,
      minOrderPiasters: 15000,
    });
    expect(r.totalPiasters).toBe(16500 - 1650 + 2500);
    expect(() => priceCart([{ itemId: "croissant", quantity: 1, modifierIds: [] }], catalog, { minOrderPiasters: 15000 })).toThrow(/min_order/);
  });
});
