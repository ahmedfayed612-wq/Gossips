import { describe, expect, it } from "vitest";
import { normalizeEgyptPhone, placeOrderSchema } from "@/lib/orders/validation";
import { quoteMinutes, isPickupPaused } from "@/lib/orders/quote";
import { formatEGP } from "@/lib/money";
import ar from "@/lib/i18n/ar";
import en from "@/lib/i18n/en";

describe("Egyptian phone numbers", () => {
  it("normalizes common formats to E.164", () => {
    for (const v of ["01012345678", "010 1234 5678", "+201012345678", "00201012345678", "201012345678", "٠١٠١٢٣٤٥٦٧٨"]) {
      expect(normalizeEgyptPhone(v)).toBe("+201012345678");
    }
    expect(normalizeEgyptPhone("01512345678")).toBe("+201512345678");
  });
  it("rejects non-mobile and junk", () => {
    for (const v of ["0221234567", "0131234567", "123", "", "01012345", "abc01012345678"]) expect(normalizeEgyptPhone(v)).toBeNull();
  });
});

describe("ready-time quote", () => {
  const base = { avgPrepMinutes: 4, minQuoteMinutes: 6, parallelBaristas: 2, rushThreshold: 12, rushExtraMinutes: 8 };
  it("has a minimum, scales with the queue, adds rush minutes", () => {
    expect(quoteMinutes({ ...base, openOrders: 0 })).toBe(6);
    expect(quoteMinutes({ ...base, openOrders: 5 })).toBe(12);
    expect(quoteMinutes({ ...base, openOrders: 12 })).toBe(26 + 8);
  });
  it("pause window", () => {
    expect(isPickupPaused(null)).toBe(false);
    expect(isPickupPaused(new Date(Date.now() + 60_000))).toBe(true);
    expect(isPickupPaused(new Date(Date.now() - 60_000))).toBe(false);
  });
});

describe("order input validation", () => {
  const ok = {
    idempotencyKey: "a".repeat(32),
    locale: "ar",
    channel: "pickup",
    lines: [{ itemId: "11111111-1111-4111-8111-111111111111", quantity: 1, modifierIds: [] }],
    name: "Mona",
    phone: "01012345678",
    paymentMethod: "cash",
  };
  it("accepts a valid pickup order and rejects broken ones", () => {
    expect(placeOrderSchema.safeParse(ok).success).toBe(true);
    expect(placeOrderSchema.safeParse({ ...ok, phone: "123" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...ok, channel: "dine_in" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...ok, channel: "delivery" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...ok, idempotencyKey: "short" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...ok, lines: [{ ...ok.lines[0], quantity: 50 }] }).success).toBe(false);
  });
});

describe("money + i18n", () => {
  it("formats piasters per locale", () => {
    expect(formatEGP(8500, "en")).toBe("EGP 85");
    expect(formatEGP(8550, "en")).toBe("EGP 85.50");
    expect(formatEGP(8500, "ar")).toBe("٨٥ ج.م");
  });
  it("Arabic dictionary has every English key", () => {
    const keys = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
    expect(keys(ar).sort()).toEqual(keys(en).sort());
  });
});
