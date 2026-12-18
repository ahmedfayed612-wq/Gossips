import { describe, expect, it } from "vitest";
import { PERMISSIONS, can, navFor, type Permission, type Role } from "@/lib/auth/permissions";

const ROLES: Role[] = ["owner", "manager", "cashier", "barista"];

describe("roles (section 9.5)", () => {
  it("baristas see only the board", () => {
    const nav = navFor("barista");
    expect(Object.entries(nav).filter(([, v]) => v).map(([k]) => k)).toEqual(["board"]);
    expect(can("barista", "order:cancel")).toBe(false);
    expect(can("barista", "order:mark_paid")).toBe(false);
  });
  it("cashiers see the board and handle cash, nothing else", () => {
    expect(can("cashier", "order:mark_paid")).toBe(true);
    expect(can("cashier", "menu:edit")).toBe(false);
    expect(can("cashier", "analytics:view")).toBe(false);
  });
  it("managers manage menu, seasons, tables but not staff, audit or payment settings", () => {
    for (const p of ["menu:edit", "seasons:edit", "tables:edit", "settings:edit"] as Permission[]) expect(can("manager", p)).toBe(true);
    for (const p of ["staff:manage", "audit:view", "payments:view"] as Permission[]) expect(can("manager", p)).toBe(false);
  });
  it("only owners see finances settings, staff and the audit log", () => {
    for (const p of ["staff:manage", "audit:view", "payments:view"] as Permission[]) {
      expect(ROLES.filter((r) => can(r, p))).toEqual(["owner"]);
    }
  });
  it("no role or unknown role can do anything", () => {
    for (const p of Object.keys(PERMISSIONS) as Permission[]) {
      expect(can(null, p)).toBe(false);
      expect(can("guest" as Role, p)).toBe(false);
    }
  });
});
