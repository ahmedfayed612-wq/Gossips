/**
 * NEEDS HUMAN REVIEW: permissions matrix (section 9.5 of the master prompt).
 * Pure module so it can be unit-tested and imported by both server and UI.
 * The UI only hides buttons; every server action calls requirePermission() itself.
 */
export type Role = "owner" | "manager" | "cashier" | "barista";

export const PERMISSIONS = {
  "board:view": ["owner", "manager", "cashier", "barista"],
  "order:advance": ["owner", "manager", "cashier", "barista"],
  "order:cancel": ["owner", "manager", "cashier"],
  "order:mark_paid": ["owner", "manager", "cashier"],
  "pickup:pause": ["owner", "manager"],
  "menu:edit": ["owner", "manager"],
  "seasons:edit": ["owner", "manager"],
  "tables:edit": ["owner", "manager"],
  "settings:edit": ["owner", "manager"],
  "analytics:view": ["owner", "manager"],
  "payments:refund": ["owner", "manager"],
  "payments:view": ["owner"],
  "staff:manage": ["owner"],
  "audit:view": ["owner"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false;
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

/** Which dashboard sections a role sees in the navigation. */
export function navFor(role: Role) {
  return {
    board: can(role, "board:view"),
    menu: can(role, "menu:edit"),
    seasons: can(role, "seasons:edit"),
    tables: can(role, "tables:edit"),
    staff: can(role, "staff:manage"),
    analytics: can(role, "analytics:view"),
    settings: can(role, "settings:edit"),
    audit: can(role, "audit:view"),
  };
}
