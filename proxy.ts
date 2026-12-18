import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["ar", "en"];

/** Adds the locale prefix (/ar default) to any page path without one. */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();
  const cookie = req.cookies.get("gs_locale")?.value;
  const locale = cookie && LOCALES.includes(cookie) ? cookie : "ar";
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
