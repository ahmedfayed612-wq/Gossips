import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

let instance: ReturnType<typeof createNeonAuth> | undefined;

/** Neon Auth (Managed Better Auth). Staff and owners only; customers never sign in. */
export function auth() {
  if (!instance) {
    instance = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!,
      cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
      logLevel: "warn",
    });
  }
  return instance;
}
