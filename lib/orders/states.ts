/**
 * Mirror of the database state machine (drizzle/0001_order_state_machine.sql) for the UI
 * and tests. The database trigger is the source of truth.
 */
import type { OrderChannel, OrderStatus } from "@/lib/db/schema";

export const OPEN_STATUSES: OrderStatus[] = ["placed", "accepted", "preparing", "ready", "out_for_delivery"];
export const TERMINAL_STATUSES: OrderStatus[] = ["served", "picked_up", "delivered", "cancelled", "refunded"];

export function allowedNext(from: OrderStatus, channel: OrderChannel, paid = false): OrderStatus[] {
  const next: OrderStatus[] = (() => {
    switch (from) {
      case "payment_pending":
        return ["placed", "payment_failed", "cancelled"];
      case "payment_failed":
        return ["payment_pending", "cancelled"];
      case "placed":
        return ["accepted", "cancelled"];
      case "accepted":
        return ["preparing", "cancelled"];
      case "preparing":
        return ["ready", "cancelled"];
      case "ready":
        return [channel === "dine_in" ? "served" : channel === "pickup" ? "picked_up" : "out_for_delivery"];
      case "out_for_delivery":
        return channel === "delivery" ? ["delivered"] : [];
      default:
        return [];
    }
  })();
  if (paid && from !== "refunded") next.push("refunded");
  return next;
}

export function canTransition(from: OrderStatus, to: OrderStatus, channel: OrderChannel, paid = false): boolean {
  return allowedNext(from, channel, paid).includes(to);
}

/** The one-tap "next" action on the orders board. */
export function boardNext(from: OrderStatus, channel: OrderChannel): OrderStatus | null {
  const forward = allowedNext(from, channel).filter((s) => s !== "cancelled" && s !== "refunded" && s !== "payment_failed");
  return forward[0] ?? null;
}

export function isCompletion(s: OrderStatus) {
  return s === "served" || s === "picked_up" || s === "delivered";
}
