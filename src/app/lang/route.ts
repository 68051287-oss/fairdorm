import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/core";

// /lang?to=th or /lang?to=en: remember the choice for a year, then go back to the page you were on.
export function GET(req: NextRequest) {
  const to = req.nextUrl.searchParams.get("to") === "th" ? "th" : "en";
  let back = "/";
  const ref = req.headers.get("referer");
  if (ref) {
    try {
      const u = new URL(ref);
      if (u.host === req.nextUrl.host) back = u.pathname + u.search + u.hash;
    } catch {}
  }
  const res = NextResponse.redirect(new URL(back, req.url), 303);
  res.cookies.set(LANG_COOKIE, to, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
