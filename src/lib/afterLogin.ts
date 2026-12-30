import "server-only";
import { createClient } from "@/lib/supabase/server";

export const safeNext = (raw: string | null | undefined, fallback = "/account") =>
  raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : fallback;

// Where to send someone who has just signed in: first-timers choose who they are on /welcome
export async function afterLoginPath(next: string) {
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return "/login?error=1";
  const { data: profile } = await sb.from("profiles").select("account_type").eq("id", auth.user.id).maybeSingle();
  if (profile && "account_type" in profile && !profile.account_type) return `/welcome?next=${encodeURIComponent(next)}`;
  return next;
}
