import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { auth } from "./server";
import { can, type Permission, type Role } from "./permissions";

export type Staff = { userId: string; email: string; name: string; role: Role; branchId: string | null };
export type SessionUser = { id: string; email: string; name: string };

export class ForbiddenError extends Error {
  constructor(public permission: Permission | "signed_in") {
    super(`forbidden: ${permission}`);
  }
}

/** The signed-in Neon Auth user, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const { data } = await auth().getSession();
    const u = data?.user;
    if (!u?.id) return null;
    return { id: String(u.id), email: String(u.email ?? ""), name: String(u.name ?? "") };
  } catch {
    return null;
  }
}

/** The signed-in user's staff record, looked up on the server every time. */
export async function getStaff(): Promise<Staff | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const [row] = await db.select().from(schema.staffRoles).where(eq(schema.staffRoles.userId, user.id));
  if (!row) return null;
  return { userId: user.id, email: user.email, name: row.displayName || user.name, role: row.role, branchId: row.branchId };
}

/**
 * NEEDS HUMAN REVIEW: the single server-side gate for dashboard actions.
 * Throws ForbiddenError when the user is not staff or lacks the permission.
 */
export async function requirePermission(permission: Permission): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) throw new ForbiddenError("signed_in");
  if (!can(staff.role, permission)) throw new ForbiddenError(permission);
  return staff;
}
