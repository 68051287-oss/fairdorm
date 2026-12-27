"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";

export async function requestTenantVerification(formData: FormData) {
  const dormId = String(formData.get("dorm_id") ?? "");
  const proof = String(formData.get("proof") ?? "");
  const moved = String(formData.get("moved_in") ?? "");
  if (!hasSupabase) redirect("/account?sent=demo");
  if (!/^[0-9a-f-]{36}$/i.test(dormId)) redirect("/account?error=dorm");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login?next=/account");
  const { count } = await sb.from("verifications").select("id", { count: "exact", head: true }).eq("user_id", data.user.id).eq("dorm_id", dormId).in("status", ["pending", "needs_proof", "approved"]);
  if (!count) {
    await sb.from("verifications").insert({
      user_id: data.user.id,
      dorm_id: dormId,
      kind: "tenant",
      status: "pending",
      note: `Proof: ${proof.slice(0, 40)}${moved ? ` · moved in ${moved.slice(0, 10)}` : ""}`,
    });
  }
  revalidatePath("/account");
  redirect("/account?sent=1");
}
