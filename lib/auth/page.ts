import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";
import type { Permission } from "./permissions";
import { ForbiddenError, requirePermission } from "./staff";

/** Page guard: signed-out -> sign-in; wrong role -> back to the board. */
export async function requirePage(permission: Permission, locale: Locale) {
  try {
    return await requirePermission(permission);
  } catch (e) {
    if (e instanceof ForbiddenError) redirect(e.permission === "signed_in" ? `/${locale}/admin/sign-in` : `/${locale}/admin`);
    throw e;
  }
}
