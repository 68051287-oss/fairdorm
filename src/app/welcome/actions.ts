"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";

const safe = (raw: FormDataEntryValue | null, fallback: string) => {
  const v = String(raw ?? "");
  return v.startsWith("/") && !v.startsWith("//") ? v : fallback;
};

// Save what kind of account this is, then send the person where that kind of person goes next
export async function setAccountType(formData: FormData) {
  const kind = String(formData.get("kind"));
  if (!["student", "owner", "other"].includes(kind)) redirect("/welcome");
  if (!hasSupabase) redirect("/account");
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/login?next=/welcome");
  await sb.rpc("set_account_type", { kind });
  revalidatePath("/", "layout");
  const next = safe(formData.get("next"), "/");
  if (formData.get("from") === "account") redirect("/account?type=saved");
  if (kind === "owner") redirect("/owners#start");
  if (kind === "student") redirect(next === "/" || next === "/account" ? "/account#verify" : next);
  redirect(next === "/account" ? "/" : next);
}
