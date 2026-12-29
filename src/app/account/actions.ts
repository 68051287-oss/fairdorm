"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";

export async function requestTenantVerification(formData: FormData) {
  const dormId = String(formData.get("dorm_id") ?? "");
  const proof = String(formData.get("proof") ?? "");
  const moved = String(formData.get("moved_in") ?? "");
  const proofPath = String(formData.get("proof_path") ?? "");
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
      // only accept a file inside the user's own folder
      proof_path: proofPath.startsWith(`${data.user.id}/`) ? proofPath.slice(0, 200) : null,
    });
  }
  revalidatePath("/account");
  redirect("/account?sent=1");
}

// Demo tools for the class presentation: switch your own role. Admin can turn this off.
export async function demoSwitch(formData: FormData) {
  if (!hasSupabase) redirect("/account");
  const role = String(formData.get("role") ?? "");
  const dorm = String(formData.get("dorm_id") ?? "");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login?next=/account");
  const { error } = await sb.rpc("demo_switch", { new_role: role, dorm: /^[0-9a-f-]{36}$/i.test(dorm) ? dorm : null });
  if (error) redirect("/account?demo=error#demo");
  revalidatePath("/", "layout");
  const next = role === "owner" ? "/owner" : role === "admin" ? "/admin" : role === "tenant" && dorm ? `/dorms/${dorm}/review` : "/account?demo=ok#demo";
  redirect(next);
}
