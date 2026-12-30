import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { afterLoginPath, safeNext } from "@/lib/afterLogin";

// The link in the sign-in email. It carries a one-time token instead of relying on the browser
// that asked for it, so it works when the email is opened on a phone, in the Gmail app, anywhere.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;
  const next = safeNext(searchParams.get("next"));
  if (token_hash) {
    try {
      const sb = await createClient();
      const { error } = await sb.auth.verifyOtp({ type, token_hash });
      if (!error) return NextResponse.redirect(`${origin}${await afterLoginPath(next)}`);
    } catch {
      // fall through to the "link expired" message
    }
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
