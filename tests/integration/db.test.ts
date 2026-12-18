/**
 * Access-control + order-flow tests against the Neon "test" branch (.env.test.local).
 * Skipped when that env is not present (e.g. CI without database secrets).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

neonConfig.webSocketConstructor = ws;
const appUrl = process.env.DATABASE_URL ?? "";
const ownerUrl = process.env.DATABASE_URL_OWNER ?? "";
const enabled = appUrl.includes("ep-cold-sound") || process.env.RUN_DB_TESTS === "1";
const d = enabled ? describe : describe.skip;

let app: Pool;
let owner: Pool;
let itemId: string;
let latteGroupMods: string[];
let branchId: string;

const key = () => randomBytes(16).toString("hex");

beforeAll(async () => {
  if (!enabled) return;
  app = new Pool({ connectionString: appUrl });
  owner = new Pool({ connectionString: ownerUrl });
  const { rows } = await app.query(`select id from menu_items where slug = 'cookies-classic'`);
  itemId = rows[0].id;
  const latte = await app.query(`
    select m.id from menu_items i join item_modifier_groups img on img.item_id = i.id
    join modifiers m on m.group_id = img.group_id and m.is_default
    where i.slug = 'ice-latte'`);
  latteGroupMods = latte.rows.map((r) => r.id);
  branchId = (await app.query(`select id from branches limit 1`)).rows[0].id;
});
afterAll(async () => {
  await app?.end();
  await owner?.end();
});

async function insertOrder(status = "placed", method = "cash", channel = "pickup") {
  const { rows } = await app.query(
    `insert into orders (public_token, branch_id, channel, pickup_code, business_day, status, subtotal_piasters, total_piasters, payment_method, idempotency_key)
     values ($1, $2, $3, $4, current_date, $5, 100, 100, $6, $7) returning id`,
    [randomBytes(16).toString("base64url"), branchId, channel, `T-${randomBytes(3).toString("hex")}`, status, method, key()],
  );
  return rows[0].id as string;
}

d("database roles (two-role model)", () => {
  it("app role cannot change the schema", async () => {
    await expect(app.query(`create table hack (id int)`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`alter table orders add column x int`)).rejects.toThrow(/must be owner|permission denied/);
    await expect(app.query(`drop table orders`)).rejects.toThrow(/must be owner|permission denied/);
  });
  it("history tables are append-only for the app", async () => {
    await expect(app.query(`update order_events set actor = 'x'`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`delete from audit_log`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`delete from loyalty_ledger`)).rejects.toThrow(/permission denied/);
  });
  it("app role cannot read auth secrets (sessions, password hashes, tokens)", async () => {
    await expect(app.query(`select * from neon_auth.session`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`select password from neon_auth.account`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`select role from neon_auth."user"`)).rejects.toThrow(/permission denied/);
    await expect(app.query(`select id, email from neon_auth."user" limit 1`)).resolves.toBeTruthy();
  });
});

d("order state machine enforced by the database", () => {
  it("rejects illegal jumps and records legal transitions in order_events", async () => {
    const id = await insertOrder();
    await expect(app.query(`update orders set status = 'ready' where id = $1`, [id])).rejects.toThrow(/illegal order transition/);
    await expect(app.query(`update orders set status = 'served' where id = $1`, [id])).rejects.toThrow(/illegal order transition/);
    await app.query(`update orders set status = 'accepted' where id = $1`, [id]);
    await app.query(`update orders set status = 'preparing' where id = $1`, [id]);
    await app.query(`update orders set status = 'ready' where id = $1`, [id]);
    await expect(app.query(`update orders set status = 'served' where id = $1`, [id])).rejects.toThrow(/illegal/); // pickup can't be "served"
    await expect(app.query(`update orders set status = 'cancelled' where id = $1`, [id])).rejects.toThrow(/illegal/);
    await app.query(`update orders set status = 'picked_up' where id = $1`, [id]);
    const ev = await app.query(`select from_status, to_status from order_events where order_id = $1 order by at, to_status`, [id]);
    expect(ev.rows.map((r) => r.to_status)).toEqual(["placed", "accepted", "preparing", "ready", "picked_up"]);
  });
  it("cash orders start placed, card orders start payment_pending", async () => {
    await expect(insertOrder("payment_pending", "cash")).rejects.toThrow(/cash orders must start as placed/);
    await expect(insertOrder("placed", "card")).rejects.toThrow(/card orders must start as payment_pending/);
    const card = await insertOrder("payment_pending", "card");
    await app.query(`update orders set status = 'payment_failed' where id = $1`, [card]);
    await app.query(`update orders set status = 'payment_pending' where id = $1`, [card]); // retry
    await app.query(`update orders set status = 'placed' where id = $1`, [card]);
  });
  it("totals and identity are immutable; refunds need a paid order", async () => {
    const id = await insertOrder();
    await expect(app.query(`update orders set total_piasters = 1 where id = $1`, [id])).rejects.toThrow(/immutable/);
    await expect(app.query(`update orders set status = 'refunded' where id = $1`, [id])).rejects.toThrow(/illegal/);
    await app.query(`update orders set payment_status = 'paid', status = 'refunded' where id = $1`, [id]);
  });
  it("idempotency key is unique at the database level", async () => {
    const k = key();
    const ins = () =>
      app.query(
        `insert into orders (public_token, branch_id, channel, pickup_code, business_day, status, subtotal_piasters, total_piasters, payment_method, idempotency_key)
         values ($1, $2, 'pickup', $3, current_date, 'placed', 1, 1, 'cash', $4)`,
        [randomBytes(16).toString("base64url"), branchId, `I-${randomBytes(3).toString("hex")}`, k],
      );
    await ins();
    await expect(ins()).rejects.toThrow(/duplicate key/);
  });
});

d("order engine (server pricing, idempotency, tokens)", () => {
  it("double taps and concurrent retries create exactly one order", async () => {
    const { placeOrder } = await import("@/lib/orders/engine");
    const input = {
      idempotencyKey: key(),
      locale: "en" as const,
      channel: "pickup" as const,
      lines: [{ itemId, quantity: 2, modifierIds: [] }],
      name: "Test",
      phone: "01012345678",
      notes: "",
      marketingConsent: false,
      paymentMethod: "cash" as const,
      pairingAccepted: false,
    };
    const results = await Promise.all([placeOrder(input), placeOrder(input), placeOrder(input)]);
    const tokens = new Set(results.map((r) => (r.ok ? r.token : r.error)));
    expect(tokens.size).toBe(1);
    const { rows } = await app.query(`select count(*)::int n, max(total_piasters) total from orders where idempotency_key = $1`, [input.idempotencyKey]);
    expect(rows[0].n).toBe(1);
    const price = (await app.query(`select price_piasters from menu_items where id = $1`, [itemId])).rows[0].price_piasters;
    expect(rows[0].total).toBe(price * 2); // server math from DB prices
  });
  it("validates modifiers and table tokens server-side", async () => {
    const { placeOrder } = await import("@/lib/orders/engine");
    const latte = (await app.query(`select id from menu_items where slug = 'ice-latte'`)).rows[0].id;
    const base = { locale: "en" as const, name: "T", phone: "01012345678", notes: "", marketingConsent: false, paymentMethod: "cash" as const, pairingAccepted: false };
    const missing = await placeOrder({ ...base, idempotencyKey: key(), channel: "pickup", lines: [{ itemId: latte, quantity: 1, modifierIds: [] }] });
    expect(missing).toEqual({ ok: false, error: "modifier_required" });
    const good = await placeOrder({ ...base, idempotencyKey: key(), channel: "pickup", lines: [{ itemId: latte, quantity: 1, modifierIds: latteGroupMods }] });
    expect(good.ok).toBe(true);
    const badTable = await placeOrder({ ...base, idempotencyKey: key(), channel: "dine_in", tableToken: "not-a-real-token", lines: [{ itemId, quantity: 1, modifierIds: [] }] });
    expect(badTable).toEqual({ ok: false, error: "table" });
  });
  it("public order lookup needs the exact 128-bit token", async () => {
    const { getPublicOrder } = await import("@/lib/orders/engine");
    const { rows } = await app.query(`select public_token, pickup_code, id from orders order by created_at desc limit 1`);
    expect(await getPublicOrder(rows[0].public_token)).not.toBeNull();
    for (const guess of [rows[0].pickup_code, rows[0].id, "1", randomBytes(16).toString("base64url"), "../../etc/passwd"]) {
      expect(await getPublicOrder(guess)).toBeNull();
    }
    const view = await getPublicOrder(rows[0].public_token);
    expect(Object.keys(view!)).not.toContain("customerPhone");
  });
  it("loyalty stamps are awarded once per completed order", async () => {
    const { placeOrder, transitionOrder } = await import("@/lib/orders/engine");
    const phone = `0101${String(Date.now()).slice(-7)}`;
    const r = await placeOrder({ idempotencyKey: key(), locale: "ar", channel: "pickup", lines: [{ itemId: (await app.query(`select id from menu_items where slug='ice-americano'`)).rows[0].id, quantity: 3, modifierIds: (await app.query(`select m.id from menu_items i join item_modifier_groups g on g.item_id=i.id join modifiers m on m.group_id=g.group_id and m.is_default where i.slug='ice-americano'`)).rows.map((x) => x.id) }], name: "L", phone, notes: "", marketingConsent: false, paymentMethod: "cash", pairingAccepted: false });
    expect(r.ok).toBe(true);
    const id = (await app.query(`select id from orders where public_token = $1`, [r.ok ? r.token : ""])).rows[0].id;
    for (const s of ["accepted", "preparing", "ready", "picked_up"] as const) await transitionOrder(id, s, "test");
    const stamps = await app.query(`select sum(delta)::int n from loyalty_ledger l join customers c on c.id = l.customer_id where c.phone = $1`, [`+2${phone}`]);
    expect(stamps.rows[0].n).toBe(3);
  });
});
