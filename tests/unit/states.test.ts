import { describe, expect, it } from "vitest";
import { allowedNext, boardNext, canTransition } from "@/lib/orders/states";

describe("order state machine (mirror of the DB trigger)", () => {
  it("walks each channel to its own terminal state", () => {
    expect(boardNext("placed", "pickup")).toBe("accepted");
    expect(boardNext("accepted", "pickup")).toBe("preparing");
    expect(boardNext("preparing", "pickup")).toBe("ready");
    expect(boardNext("ready", "pickup")).toBe("picked_up");
    expect(boardNext("ready", "dine_in")).toBe("served");
    expect(boardNext("ready", "delivery")).toBe("out_for_delivery");
    expect(boardNext("out_for_delivery", "delivery")).toBe("delivered");
    expect(boardNext("served", "dine_in")).toBeNull();
  });
  it("rejects illegal jumps", () => {
    expect(canTransition("placed", "ready", "pickup")).toBe(false);
    expect(canTransition("ready", "served", "pickup")).toBe(false);
    expect(canTransition("ready", "cancelled", "pickup")).toBe(false);
    expect(canTransition("cancelled", "placed", "pickup")).toBe(false);
    expect(canTransition("picked_up", "refunded", "pickup", false)).toBe(false);
    expect(canTransition("picked_up", "refunded", "pickup", true)).toBe(true);
  });
  it("payment flow", () => {
    expect(allowedNext("payment_pending", "pickup")).toEqual(["placed", "payment_failed", "cancelled"]);
    expect(allowedNext("payment_failed", "pickup")).toEqual(["payment_pending", "cancelled"]);
  });
});
