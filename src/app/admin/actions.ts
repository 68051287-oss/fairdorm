"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, hasSupabase } from "@/lib/supabase/server";

// Every admin action checks the role here, and the database rules check it again.
async function adminClient() {
  if (!hasSupabase) redirect("/admin?demo=1");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login?next=/admin");
  const { data: p } = await sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  if (p?.role !== "admin") redirect("/admin");
  return { sb, uid: data.user.id };
}

export async function decideVerification(formData: FormData) {
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["approved", "needs_proof", "rejected"].includes(status)) return;
  const { sb, uid } = await adminClient();
  const { data: v } = await sb.from("verifications").update({ status, decided_by: uid, decided_at: new Date().toISOString() }).eq("id", id).select("*").maybeSingle();
  // The documents are only needed for the check: delete them once a final decision is made
  const paths: string[] = Array.from(new Set([...(v?.proof_paths ?? []), ...(v?.proof_path ? [v.proof_path] : [])]));
  if (paths.length && status !== "needs_proof") {
    await sb.storage.from("proofs").remove(paths);
    const { error } = await sb.from("verifications").update({ proof_path: null, proof_paths: [] }).eq("id", id);
    if (error) await sb.from("verifications").update({ proof_path: null }).eq("id", id);
  }
  if (status === "approved" && v?.user_id) {
    await sb.from("profiles").update({ role: v.kind === "owner" ? "owner" : "tenant" }).eq("id", v.user_id).neq("role", "admin");
    // An approved owner's new dorm goes live
    if (v.kind === "owner" && v.dorm_id) await sb.from("dorms").update({ status: "published" }).eq("id", v.dorm_id).eq("status", "draft");
  }
  revalidatePath("/admin");
  redirect(`/admin?done=${status}#queue`);
}

export async function resolveFlags(formData: FormData) {
  const dormId = String(formData.get("dorm_id"));
  const { sb } = await adminClient();
  await sb.from("reach_reports").update({ resolved: true }).eq("dorm_id", dormId).eq("resolved", false);
  revalidatePath("/admin");
  redirect("/admin?done=resolved#flags");
}

export async function addTariff(formData: FormData) {
  const provider = String(formData.get("provider"));
  const kind = String(formData.get("kind"));
  const rate = Number(formData.get("rate"));
  const from = String(formData.get("from"));
  const note = String(formData.get("note") ?? "").slice(0, 200);
  if (!["MEA", "PEA", "MWA", "PWA"].includes(provider) || !["electricity", "water"].includes(kind) || !(rate > 0 && rate < 100) || !/^\d{4}-\d{2}-\d{2}$/.test(from)) return;
  const { sb } = await adminClient();
  await sb.from("utility_tariffs").insert({ provider, kind, avg_rate_per_unit: rate, effective_from: from, note: note || null });
  revalidatePath("/admin");
  redirect("/admin?done=rate#flags");
}

export async function setReviewStatus(formData: FormData) {
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  if (!["published", "hidden"].includes(status) || !/^[0-9a-f-]{36}$/i.test(id)) return;
  const { sb } = await adminClient();
  await sb.from("reviews").update({ status }).eq("id", id);
  revalidatePath("/admin");
  redirect(`/admin?done=${status === "hidden" ? "hidden" : "kept"}#reviews`);
}

export async function setDemoTools(formData: FormData) {
  const { sb } = await adminClient();
  await sb.from("app_settings").update({ demo_tools: formData.get("on") === "1" }).eq("id", 1);
  revalidatePath("/admin");
  redirect(`/admin?done=${formData.get("on") === "1" ? "demo_on" : "demo_off"}#reviews`);
}

export async function saveLeaseCheck(formData: FormData) {
  const id = String(formData.get("dorm_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const { sb } = await adminClient();
  await sb
    .from("dorms")
    .update({
      lease_utilities_ok: formData.get("utilities") === "on",
      lease_deposit_ok: formData.get("deposit") === "on",
      lease_return_ok: formData.get("return") === "on",
      lease_checked_at: new Date().toISOString().slice(0, 10),
    })
    .eq("id", id);
  revalidatePath("/admin");
  revalidatePath(`/dorms/${id}`);
  redirect("/admin?done=lease#lease");
}

// Reported content: remove it for good (a strike for the author) or put it back
export async function decideReport(formData: FormData) {
  const kind = String(formData.get("kind"));
  const target = String(formData.get("target") ?? "");
  const photo = String(formData.get("photo") ?? "") || null;
  const remove = formData.get("decision") === "remove";
  if (!["review", "reply", "dorm_photo", "roommate_post", "message"].includes(kind) || !/^[0-9a-f-]{36}$/i.test(target)) return;
  const { sb } = await adminClient();
  await sb.rpc("decide_report", { k: kind, target, pic: photo, remove });
  revalidatePath("/admin");
  revalidatePath("/roommates");
  redirect(`/admin?done=${remove ? "report_removed" : "report_kept"}#reports`);
}
