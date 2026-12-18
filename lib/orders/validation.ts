import { z } from "zod";

import { normalizeEgyptPhone } from "./phone";
export { normalizeEgyptPhone, toLatinDigits } from "./phone";

export const cartLineSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().int().min(1).max(20),
  modifierIds: z.array(z.string().uuid()).max(12),
  notes: z.string().max(200).optional(),
});

const utm = z.string().max(100).optional().nullable();

export const placeOrderSchema = z
  .object({
    idempotencyKey: z.string().min(16).max(64).regex(/^[A-Za-z0-9_-]+$/),
    locale: z.enum(["ar", "en"]),
    channel: z.enum(["dine_in", "pickup", "delivery"]),
    tableToken: z.string().max(64).optional().nullable(),
    lines: z.array(cartLineSchema).min(1).max(30),
    name: z.string().trim().min(1).max(60),
    phone: z.string().max(30),
    notes: z.string().max(300).optional().default(""),
    marketingConsent: z.boolean().optional().default(false),
    paymentMethod: z.enum(["cash", "card"]),
    deliveryZoneId: z.string().uuid().optional().nullable(),
    address: z.object({ line: z.string().trim().min(3).max(200), landmark: z.string().max(120).optional() }).optional().nullable(),
    promoCode: z.string().trim().max(30).optional().nullable(),
    pairingAccepted: z.boolean().optional().default(false),
    slotId: z.string().uuid().optional().nullable(),
    utm: z.object({ source: utm, medium: utm, campaign: utm, content: utm }).optional().nullable(),
  })
  .superRefine((v, ctx) => {
    if (!normalizeEgyptPhone(v.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "phone" });
    if (v.channel === "dine_in" && !v.tableToken) ctx.addIssue({ code: "custom", path: ["tableToken"], message: "table" });
    if (v.channel === "delivery") {
      if (!v.deliveryZoneId) ctx.addIssue({ code: "custom", path: ["deliveryZoneId"], message: "area" });
      if (!v.address) ctx.addIssue({ code: "custom", path: ["address"], message: "address" });
    }
  });

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
