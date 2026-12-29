"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { REPORT_REASONS } from "@/lib/moderation";

const KINDS = ["review", "reply", "dorm_photo", "roommate_post", "message"] as const;

// Send the person back to the page they reported from, with a short result in the address.
function backTo(raw: string, result: string) {
  const safe = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  const [pathAndQuery, hash = ""] = safe.split("#");
  const u = new URL(pathAndQuery, "http://x");
  u.searchParams.set("report", result);
  return `${u.pathname}${u.search}${hash ? `#${hash}` : ""}`;
}

export async function reportContent(formData: FormData) {
  const back = String(formData.get("back") ?? "/");
  const kind = String(formData.get("kind"));
  const target = String(formData.get("target") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const photo = String(formData.get("photo") ?? "") || null;
  const note = String(formData.get("note") ?? "").trim().slice(0, 300) || null;
  if (!hasSupabase) redirect(backTo(back, "demo"));
  if (!(KINDS as readonly string[]).includes(kind) || !/^[0-9a-f-]{36}$/i.test(target)) redirect(backTo(back, "error"));
  if (!(reason in REPORT_REASONS)) redirect(backTo(back, "reason"));
  if (kind === "dorm_photo" && !photo) redirect(backTo(back, "photo"));

  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect(`/login?next=${encodeURIComponent(back.split("#")[0])}`);

  const { data, error } = await sb.rpc("report_content", { k: kind, target, why: reason, note, photo });
  if (error) redirect(backTo(back, "error"));
  revalidatePath(back.split(/[?#]/)[0]);
  revalidatePath("/admin");
  redirect(backTo(back, data === "hidden" ? "hidden" : "sent"));
}
