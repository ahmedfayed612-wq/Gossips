import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/orders/states";

/** Staff-only: open orders for the live board. Only call after requirePermission("board:view"). */
export async function getBoard(branchId: string) {
  const orders = await db
    .select()
    .from(s.orders)
    .where(and(eq(s.orders.branchId, branchId), inArray(s.orders.status, OPEN_STATUSES)))
    .orderBy(asc(s.orders.createdAt))
    .limit(200);
  const ids = orders.map((o) => o.id);
  const items = ids.length ? await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, ids)) : [];
  const mods = items.length ? await db.select().from(s.orderItemModifiers).where(inArray(s.orderItemModifiers.orderItemId, items.map((i) => i.id))) : [];
  const tableIds = [...new Set(orders.map((o) => o.tableId).filter((x): x is string => !!x))];
  const tables = tableIds.length ? await db.select().from(s.diningTables).where(inArray(s.diningTables.id, tableIds)) : [];
  const zoneIds = [...new Set(orders.map((o) => o.deliveryZoneId).filter((x): x is string => !!x))];
  const zones = zoneIds.length ? await db.select().from(s.deliveryZones).where(inArray(s.deliveryZones.id, zoneIds)) : [];
  return orders.map((o) => ({
    id: o.id,
    code: o.pickupCode,
    status: o.status,
    channel: o.channel,
    table: tables.find((t) => t.id === o.tableId)?.label ?? null,
    zone: zones.find((z) => z.id === o.deliveryZoneId) ?? null,
    address: o.deliveryAddress,
    customerName: o.customerName,
    customerPhone: o.channel === "delivery" ? o.customerPhone : null,
    notes: o.notes,
    totalPiasters: o.totalPiasters,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    createdAt: o.createdAt.toISOString(),
    items: items
      .filter((i) => i.orderId === o.id)
      .map((i) => ({
        nameAr: i.nameAr,
        nameEn: i.nameEn,
        quantity: i.quantity,
        notes: i.notes,
        modifiers: mods.filter((m) => m.orderItemId === i.id).map((m) => ({ nameAr: m.nameAr, nameEn: m.nameEn })),
      })),
  }));
}
export type BoardOrder = Awaited<ReturnType<typeof getBoard>>[number];
