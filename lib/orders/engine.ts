import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db, schema as s, type Tx } from "@/lib/db";
import { cairoDay } from "@/lib/money";
import { getCatalog, getQueueState } from "@/lib/data/menu";
import { normalizeEgyptPhone, type PlaceOrderInput } from "./validation";
import { PricingError, priceCart, type Promo } from "./pricing";
import { isCompletion } from "./states";
import type { OrderStatus } from "@/lib/db/schema";

export type PlaceOrderResult =
  | { ok: true; token: string; pickupCode: string; duplicate: boolean }
  | { ok: false; error: "paused" | "table" | "area" | "promo" | "delivery_off" | "card_unavailable" | PricingError["code"] };

/** 128-bit random token for the public order-status URL. Never sequential. */
export const newPublicToken = () => randomBytes(16).toString("base64url");

async function setActor(tx: Tx, actor: string, device = "") {
  await tx.execute(sql`select set_config('gossips.actor', ${actor}, true), set_config('gossips.device', ${device.slice(0, 120)}, true)`);
}

async function findByIdempotencyKey(key: string) {
  const [o] = await db
    .select({ token: s.orders.publicToken, code: s.orders.pickupCode })
    .from(s.orders)
    .where(eq(s.orders.idempotencyKey, key));
  return o ?? null;
}

/**
 * NEEDS HUMAN REVIEW: order creation (money + state).
 * Idempotent on idempotencyKey, prices recalculated from the DB, single transaction.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const existing = await findByIdempotencyKey(input.idempotencyKey);
  if (existing) return { ok: true, token: existing.token, pickupCode: existing.code, duplicate: true };

  if (input.paymentMethod === "card") return { ok: false, error: "card_unavailable" }; // Phase 3: Paymob

  const [{ branch, pickupPaused, readyInMinutes }, catalog] = await Promise.all([getQueueState(), getCatalog()]);
  if (input.channel === "pickup" && pickupPaused) return { ok: false, error: "paused" };
  if (input.channel === "delivery" && !branch.deliveryEnabled) return { ok: false, error: "delivery_off" };

  let tableId: string | null = null;
  if (input.channel === "dine_in") {
    const [t] = await db
      .select()
      .from(s.diningTables)
      .where(and(eq(s.diningTables.qrToken, input.tableToken ?? ""), eq(s.diningTables.active, true)));
    if (!t) return { ok: false, error: "table" };
    tableId = t.id;
  }

  let zone: typeof s.deliveryZones.$inferSelect | null = null;
  if (input.channel === "delivery") {
    const [z] = await db
      .select()
      .from(s.deliveryZones)
      .where(and(eq(s.deliveryZones.id, input.deliveryZoneId ?? ""), eq(s.deliveryZones.active, true)));
    if (!z) return { ok: false, error: "area" };
    zone = z;
  }

  let promoRow: typeof s.promoCodes.$inferSelect | null = null;
  if (input.promoCode) {
    const now = new Date();
    const [p] = await db
      .select()
      .from(s.promoCodes)
      .where(
        and(
          eq(s.promoCodes.code, input.promoCode.toUpperCase()),
          eq(s.promoCodes.active, true),
          or(isNull(s.promoCodes.startsAt), lte(s.promoCodes.startsAt, now)),
          or(isNull(s.promoCodes.endsAt), gt(s.promoCodes.endsAt, now)),
          or(isNull(s.promoCodes.maxUses), sql`${s.promoCodes.uses} < ${s.promoCodes.maxUses}`),
        ),
      );
    if (!p) return { ok: false, error: "promo" };
    promoRow = p;
  }
  const promo: Promo | null = promoRow
    ? ({ kind: promoRow.kind, value: promoRow.value, minOrderPiasters: promoRow.minOrderPiasters } as Promo)
    : null;

  let priced: ReturnType<typeof priceCart>;
  try {
    priced = priceCart(input.lines, catalog.items, {
      promo,
      deliveryFeePiasters: zone?.feePiasters ?? 0,
      minOrderPiasters: zone?.minOrderPiasters ?? 0,
      serviceChargeBps: branch.serviceChargeBps,
    });
  } catch (e) {
    if (e instanceof PricingError) return { ok: false, error: e.code };
    throw e;
  }

  const phone = normalizeEgyptPhone(input.phone)!;
  const day = cairoDay();
  const token = newPublicToken();

  try {
    const result = await db.transaction(async (tx) => {
      await setActor(tx, "customer", "web");
      const [counter] = await tx
        .insert(s.orderCounters)
        .values({ branchId: branch.id, businessDay: day, lastNumber: 101 })
        .onConflictDoUpdate({
          target: [s.orderCounters.branchId, s.orderCounters.businessDay],
          set: { lastNumber: sql`${s.orderCounters.lastNumber} + 1` },
        })
        .returning();
      const pickupCode = `G-${counter.lastNumber}`;

      const [customer] = await tx
        .insert(s.customers)
        .values({ phone, name: input.name, locale: input.locale, marketingConsent: input.marketingConsent })
        .onConflictDoUpdate({
          target: s.customers.phone,
          set: { name: input.name, locale: input.locale, ...(input.marketingConsent ? { marketingConsent: true } : {}) },
        })
        .returning({ id: s.customers.id });

      const [order] = await tx
        .insert(s.orders)
        .values({
          publicToken: token,
          branchId: branch.id,
          channel: input.channel,
          tableId,
          pickupCode,
          businessDay: day,
          status: "placed",
          subtotalPiasters: priced.subtotalPiasters,
          discountPiasters: priced.discountPiasters,
          deliveryFeePiasters: priced.deliveryFeePiasters,
          serviceChargePiasters: priced.serviceChargePiasters,
          totalPiasters: priced.totalPiasters,
          paymentMethod: "cash",
          paymentStatus: "unpaid",
          idempotencyKey: input.idempotencyKey,
          customerId: customer.id,
          customerName: input.name,
          customerPhone: phone,
          notes: input.notes ?? "",
          deliveryZoneId: zone?.id ?? null,
          deliveryAddress: input.channel === "delivery" && input.address ? { line: input.address.line, landmark: input.address.landmark } : null,
          promoCodeId: promoRow?.id ?? null,
          pairingAccepted: !!input.pairingAccepted,
          utmSource: input.utm?.source ?? null,
          utmMedium: input.utm?.medium ?? null,
          utmCampaign: input.utm?.campaign ?? null,
          utmContent: input.utm?.content ?? null,
          locale: input.locale,
          quotedReadyAt: new Date(Date.now() + readyInMinutes * 60_000),
        })
        .returning({ id: s.orders.id });

      for (const line of priced.lines) {
        const [oi] = await tx
          .insert(s.orderItems)
          .values({
            orderId: order.id,
            itemId: line.itemId,
            nameAr: line.nameAr,
            nameEn: line.nameEn,
            unitPricePiasters: line.unitPricePiasters,
            quantity: line.quantity,
            lineTotalPiasters: line.lineTotalPiasters,
            isDrink: line.isDrink,
            notes: line.notes,
          })
          .returning({ id: s.orderItems.id });
        if (line.modifiers.length) {
          await tx.insert(s.orderItemModifiers).values(
            line.modifiers.map((m) => ({
              orderItemId: oi.id,
              modifierId: m.id,
              groupNameAr: m.groupNameAr,
              groupNameEn: m.groupNameEn,
              nameAr: m.nameAr,
              nameEn: m.nameEn,
              priceDeltaPiasters: m.priceDeltaPiasters,
            })),
          );
        }
      }

      if (promoRow) {
        await tx.update(s.promoCodes).set({ uses: sql`${s.promoCodes.uses} + 1` }).where(eq(s.promoCodes.id, promoRow.id));
      }

      // Physical lid charms: one per seasonal drink, while they last.
      if (priced.seasonalCount > 0) {
        await tx.execute(sql`
          update charm_stock set quantity_left = greatest(0, quantity_left - ${priced.seasonalCount}), updated_at = now()
          where season_id in (
            select si.season_id from season_items si join seasons se on se.id = si.season_id
            where si.item_id in (${sql.join(
              priced.lines.filter((l) => l.isSeasonal).map((l) => sql`${l.itemId}::uuid`),
              sql`, `,
            )}) and (se.pinned or now() between se.starts_at and se.ends_at)
          )`);
      }

      await tx.insert(s.analyticsEvents).values({
        name: "order_placed",
        orderId: order.id,
        utmSource: input.utm?.source ?? null,
        utmMedium: input.utm?.medium ?? null,
        utmCampaign: input.utm?.campaign ?? null,
        utmContent: input.utm?.content ?? null,
        props: { channel: input.channel, total: priced.totalPiasters, pairing: !!input.pairingAccepted },
      });

      return { pickupCode };
    });
    return { ok: true, token, pickupCode: result.pickupCode, duplicate: false };
  } catch (e) {
    // A concurrent retry with the same key won the race: return that order.
    const again = await findByIdempotencyKey(input.idempotencyKey);
    if (again) return { ok: true, token: again.token, pickupCode: again.code, duplicate: true };
    throw e;
  }
}

/** Public order view by unguessable token. Returns only what the customer needs. */
export async function getPublicOrder(token: string) {
  if (!/^[A-Za-z0-9_-]{20,30}$/.test(token)) return null;
  const [o] = await db.select().from(s.orders).where(eq(s.orders.publicToken, token));
  if (!o) return null;
  const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id));
  const mods = items.length
    ? await db.select().from(s.orderItemModifiers).where(inArray(s.orderItemModifiers.orderItemId, items.map((i) => i.id)))
    : [];
  let tableLabel: string | null = null;
  if (o.tableId) {
    const [t] = await db.select({ label: s.diningTables.label }).from(s.diningTables).where(eq(s.diningTables.id, o.tableId));
    tableLabel = t?.label ?? null;
  }
  let stamps: number | null = null;
  if (o.customerId) {
    const [r] = await db
      .select({ n: sql<number>`coalesce(sum(${s.loyaltyLedger.delta}), 0)::int` })
      .from(s.loyaltyLedger)
      .where(eq(s.loyaltyLedger.customerId, o.customerId));
    stamps = r.n;
  }
  return {
    status: o.status,
    channel: o.channel,
    pickupCode: o.pickupCode,
    tableLabel,
    customerName: o.customerName,
    totalPiasters: o.totalPiasters,
    subtotalPiasters: o.subtotalPiasters,
    discountPiasters: o.discountPiasters,
    deliveryFeePiasters: o.deliveryFeePiasters,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    quotedReadyAt: o.quotedReadyAt?.toISOString() ?? null,
    createdAt: o.createdAt.toISOString(),
    stamps,
    items: items.map((i) => ({
      nameAr: i.nameAr,
      nameEn: i.nameEn,
      quantity: i.quantity,
      lineTotalPiasters: i.lineTotalPiasters,
      modifiers: mods.filter((m) => m.orderItemId === i.id).map((m) => ({ nameAr: m.nameAr, nameEn: m.nameEn })),
    })),
  };
}
export type PublicOrder = NonNullable<Awaited<ReturnType<typeof getPublicOrder>>>;

/** Stamps per qualifying drink. TODO(gossips): confirm the loyalty rule. */
export const LOYALTY_GOAL = 6;

/**
 * NEEDS HUMAN REVIEW: staff status change. The DB trigger rejects illegal transitions.
 * Completion awards loyalty stamps once per order (unique index on order_id + reason).
 */
export async function transitionOrder(orderId: string, to: OrderStatus, actor: string, device = "") {
  return db.transaction(async (tx) => {
    await setActor(tx, actor, device);
    const [o] = await tx.update(s.orders).set({ status: to }).where(eq(s.orders.id, orderId)).returning();
    if (!o) throw new Error("order not found");
    if (isCompletion(to) && o.customerId) {
      const [{ drinks }] = await tx
        .select({ drinks: sql<number>`coalesce(sum(${s.orderItems.quantity}) filter (where ${s.orderItems.isDrink}), 0)::int` })
        .from(s.orderItems)
        .where(eq(s.orderItems.orderId, o.id));
      if (drinks > 0) {
        await tx
          .insert(s.loyaltyLedger)
          .values({ customerId: o.customerId, orderId: o.id, delta: drinks, reason: "earn" })
          .onConflictDoNothing();
      }
    }
    return o;
  });
}

/** NEEDS HUMAN REVIEW: cash collected at the counter / on delivery. */
export async function markCashPaid(orderId: string, actor: string) {
  return db.transaction(async (tx) => {
    await setActor(tx, actor, "");
    const [o] = await tx
      .update(s.orders)
      .set({ paymentStatus: "paid" })
      .where(and(eq(s.orders.id, orderId), eq(s.orders.paymentMethod, "cash"), eq(s.orders.paymentStatus, "unpaid")))
      .returning();
    if (!o) return null;
    await tx.insert(s.payments).values({ orderId: o.id, provider: "cash", providerRef: `cash-${o.id}`, amountPiasters: o.totalPiasters, status: "paid" });
    return o;
  });
}
