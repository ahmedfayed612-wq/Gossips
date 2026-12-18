import "server-only";
import { NextResponse } from "next/server";
import { ForbiddenError, requirePermission, type Staff } from "./staff";
import type { Permission } from "./permissions";

/** Route-handler guard: 401 when signed out / not staff, 403 when the role lacks the permission. */
export async function guard(permission: Permission): Promise<Staff | NextResponse> {
  try {
    return await requirePermission(permission);
  } catch (e) {
    if (e instanceof ForbiddenError) {
      return NextResponse.json({ error: e.permission === "signed_in" ? "unauthorized" : "forbidden" }, { status: e.permission === "signed_in" ? 401 : 403 });
    }
    throw e;
  }
}
