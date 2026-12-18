import { auth } from "@/lib/auth/server";

/** Neon Auth (Managed Better Auth) proxy for staff sign-in. Created lazily so builds need no env. */
type Ctx = { params: Promise<{ path: string[] }> };
export const GET = (req: Request, ctx: Ctx) => auth().handler().GET(req, ctx);
export const POST = (req: Request, ctx: Ctx) => auth().handler().POST(req, ctx);
