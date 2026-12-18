"use server";
/**
 * NEEDS HUMAN REVIEW: dashboard mutations. Every action re-checks the role on the server
 * (requirePermission) and writes the audit log. The UI hiding a button is not security.
 */
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/staff";
import { db, schema as s } from "@/lib/db";
import { getDefaultBranch } from "@/lib/data/menu";

type Result = { ok: true } | { ok: false; error: string };
const uuid = z.string().uuid();

export async function setSoldOut(itemId: string, soldOut: boolean): Promise<Result> {
  const staff = await requirePermission("menu:edit");
  const id = uuid.parse(itemId);
  const [before] = await db.select().from(s.menuItems).where(eq(s.menuItems.id, id));
  if (!before) return { ok: false, error: "not_found" };
  await db.update(s.menuItems).set({ soldOut }).where(eq(s.menuItems.id, id));
  await audit(staff, "menu.sold_out", "menu_item", id, { soldOut: before.soldOut }, { soldOut });
  revalidatePath("/", "layout");
  return { ok: true };
}

const itemEdit = z.object({
  id: z.string().uuid(),
  nameEn: z.string().trim().min(1).max(80),
  nameAr: z.string().trim().min(1).max(80),
  pricePounds: z.coerce.number().min(0).max(10000),
  photoUrl: z.string().trim().max(500).refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "photo").optional(),
});

/** Price changes are written to the audit log (before/after, who, when). */
export async function updateItem(_: Result | null, form: FormData): Promise<Result> {
  const staff = await requirePermission("menu:edit");
  const parsed = itemEdit.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "validation" };
  const v = parsed.data;
  const [before] = await db.select().from(s.menuItems).where(eq(s.menuItems.id, v.id));
  if (!before) return { ok: false, error: "not_found" };
  const after = { nameEn: v.nameEn, nameAr: v.nameAr, pricePiasters: Math.round(v.pricePounds * 100), ...(v.photoUrl !== undefined ? { photoUrl: v.photoUrl || null } : {}) };
  await db.update(s.menuItems).set(after).where(eq(s.menuItems.id, v.id));
  await audit(staff, before.pricePiasters !== after.pricePiasters ? "menu.price_change" : "menu.edit", "menu_item", v.id, { nameEn: before.nameEn, nameAr: before.nameAr, pricePiasters: before.pricePiasters, photoUrl: before.photoUrl }, after);
  revalidatePath("/", "layout");
  return { ok: true };
}

const newItem = z.object({
  categoryId: z.string().uuid(),
  nameEn: z.string().trim().min(1).max(80),
  nameAr: z.string().trim().min(1).max(80),
  pricePounds: z.coerce.number().min(0).max(10000),
  isDrink: z.enum(["on", "off"]).optional(),
});

export async function createItem(_: Result | null, form: FormData): Promise<Result> {
  const staff = await requirePermission("menu:edit");
  const parsed = newItem.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "validation" };
  const v = parsed.data;
  const slug = `${v.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${randomBytes(2).toString("hex")}`;
  const [row] = await db
    .insert(s.menuItems)
    .values({ categoryId: v.categoryId, slug, nameEn: v.nameEn, nameAr: v.nameAr, pricePiasters: Math.round(v.pricePounds * 100), isDrink: v.isDrink === "on" })
    .returning();
  await audit(staff, "menu.create", "menu_item", row.id, null, { nameEn: row.nameEn, pricePiasters: row.pricePiasters });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addTable(_: Result | null, form: FormData): Promise<Result> {
  const staff = await requirePermission("tables:edit");
  const parsed = z.object({ label: z.string().trim().min(1).max(20) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "validation" };
  const branch = await getDefaultBranch();
  const [row] = await db
    .insert(s.diningTables)
    .values({ branchId: branch.id, label: parsed.data.label, qrToken: randomBytes(12).toString("base64url") })
    .onConflictDoNothing()
    .returning();
  if (!row) return { ok: false, error: "exists" };
  await audit(staff, "tables.create", "table", row.id, null, { label: row.label });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Rotating a token invalidates the printed QR for that table (e.g. if a card is stolen). */
export async function rotateTableToken(tableId: string): Promise<Result> {
  const staff = await requirePermission("tables:edit");
  const id = uuid.parse(tableId);
  await db.update(s.diningTables).set({ qrToken: randomBytes(12).toString("base64url") }).where(eq(s.diningTables.id, id));
  await audit(staff, "tables.rotate_token", "table", id, null, null);
  revalidatePath("/", "layout");
  return { ok: true };
}

const roleSchema = z.enum(["owner", "manager", "cashier", "barista"]);

/** Owner only. An owner cannot remove or downgrade their own owner role (no lock-out). */
export async function grantRole(userId: string, role: string): Promise<Result> {
  const staff = await requirePermission("staff:manage");
  const id = uuid.parse(userId);
  const r = roleSchema.parse(role);
  if (id === staff.userId && r !== "owner") return { ok: false, error: "self" };
  const users = await db.execute<{ id: string; email: string; name: string }>(
    // neon_auth."user" is readable (id, name, email) by the app role.
    sql`select id, email, name from neon_auth."user" where id = ${id}`,
  );
  const user = users.rows[0];
  if (!user) return { ok: false, error: "not_found" };
  const [before] = await db.select().from(s.staffRoles).where(eq(s.staffRoles.userId, id));
  await db
    .insert(s.staffRoles)
    .values({ userId: id, email: user.email, displayName: user.name ?? "", role: r, grantedBy: staff.userId })
    .onConflictDoUpdate({ target: s.staffRoles.userId, set: { role: r, grantedBy: staff.userId } });
  await audit(staff, "staff.grant", "staff_role", id, before ? { role: before.role } : null, { role: r, email: user.email });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function revokeRole(userId: string): Promise<Result> {
  const staff = await requirePermission("staff:manage");
  const id = uuid.parse(userId);
  if (id === staff.userId) return { ok: false, error: "self" };
  const [before] = await db.select().from(s.staffRoles).where(eq(s.staffRoles.userId, id));
  await db.delete(s.staffRoles).where(eq(s.staffRoles.userId, id));
  await audit(staff, "staff.revoke", "staff_role", id, before ? { role: before.role, email: before.email } : null, null);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setSeasonPinned(seasonId: string, pinned: boolean): Promise<Result> {
  const staff = await requirePermission("seasons:edit");
  const id = uuid.parse(seasonId);
  if (pinned) await db.update(s.seasons).set({ pinned: false }).where(eq(s.seasons.pinned, true));
  await db.update(s.seasons).set({ pinned }).where(eq(s.seasons.id, id));
  await audit(staff, "season.pin", "season", id, null, { pinned });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateCharmStock(_: Result | null, form: FormData): Promise<Result> {
  const staff = await requirePermission("seasons:edit");
  const parsed = z
    .object({ seasonId: z.string().uuid(), total: z.coerce.number().int().min(0).max(100000), left: z.coerce.number().int().min(0).max(100000) })
    .refine((v) => v.left <= v.total)
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "validation" };
  const v = parsed.data;
  const [before] = await db.select().from(s.charmStock).where(eq(s.charmStock.seasonId, v.seasonId));
  await db
    .insert(s.charmStock)
    .values({ seasonId: v.seasonId, quantityTotal: v.total, quantityLeft: v.left })
    .onConflictDoUpdate({ target: s.charmStock.seasonId, set: { quantityTotal: v.total, quantityLeft: v.left } });
  await audit(staff, "season.charm_stock", "season", v.seasonId, before ?? null, { quantityTotal: v.total, quantityLeft: v.left });
  revalidatePath("/", "layout");
  return { ok: true };
}

const settingsSchema = z.object({
  avgPrepMinutes: z.coerce.number().int().min(1).max(60),
  minQuoteMinutes: z.coerce.number().int().min(1).max(120),
  parallelBaristas: z.coerce.number().int().min(1).max(10),
  rushThreshold: z.coerce.number().int().min(1).max(200),
  rushExtraMinutes: z.coerce.number().int().min(0).max(120),
  lateThresholdMinutes: z.coerce.number().int().min(1).max(120),
  deliveryEnabled: z.enum(["on"]).optional(),
  pickupPointEn: z.string().trim().max(200),
  pickupPointAr: z.string().trim().max(200),
  whatsappPhone: z.string().trim().regex(/^(20\d{10})?$/, "phone"),
});

export async function updateSettings(_: Result | null, form: FormData): Promise<Result> {
  const staff = await requirePermission("settings:edit");
  const parsed = settingsSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "validation" };
  const branch = await getDefaultBranch();
  const { deliveryEnabled, ...rest } = parsed.data;
  const after = { ...rest, deliveryEnabled: deliveryEnabled === "on" };
  await db.update(s.branches).set(after).where(eq(s.branches.id, branch.id));
  await audit(staff, "settings.update", "branch", branch.id, Object.fromEntries(Object.keys(after).map((k) => [k, branch[k as keyof typeof branch]])), after);
  revalidatePath("/", "layout");
  return { ok: true };
}
