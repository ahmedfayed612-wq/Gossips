import "server-only";
import { db, schema as s } from "@/lib/db";
import type { Staff } from "@/lib/auth/staff";

/** Append-only audit trail for dashboard changes (prices, roles, settings...). */
export async function audit(staff: Staff, action: string, entity: string, entityId: string, before: unknown, after: unknown) {
  await db.insert(s.auditLog).values({
    actorUserId: staff.userId,
    actorEmail: staff.email,
    action,
    entity,
    entityId,
    before: (before ?? null) as object | null,
    after: (after ?? null) as object | null,
  });
}
