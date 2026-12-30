import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { afterLoginPath, safeNext } from "@/lib/afterLogin";

// Google sends the user back here with a one-time code. This only works in the browser that
// started the sign-in, which is fine for Google. Email links use /auth/confirm instead.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  if (code) {
    const sb = await createClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${await afterLoginPath(next)}`);
  }
  // No code: this is an email link. Its sign-in is in the part of the address after "#", which only
  // the browser can read, and the browser keeps it across this redirect.
  return NextResponse.redirect(`${origin}/auth/finish?next=${encodeURIComponent(next)}`);
}
