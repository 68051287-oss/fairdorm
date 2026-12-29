"use server";
import { redirect } from "next/navigation";
import { createClient, hasSupabase } from "@/lib/supabase/server";

// "Can't reach the owner? Tell us" — signed-in users only, once per dorm per day.
export async function reportCantReach(formData: FormData) {
  const dormId = String(formData.get("dorm_id") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 300);
  if (!/^[0-9a-f-]{36}$/i.test(dormId)) redirect("/dorms");
  if (!hasSupabase) redirect(`/dorms/${dormId}?reported=demo`);

  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect(`/login?next=/dorms/${dormId}`);

  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count } = await sb.from("reach_reports").select("id", { count: "exact", head: true }).eq("dorm_id", dormId).eq("user_id", data.user.id).gte("created_at", since);
  if (!count) await sb.from("reach_reports").insert({ dorm_id: dormId, user_id: data.user.id, note: note || null });
  redirect(`/dorms/${dormId}?reported=1#contact`);
}

// Anyone signed in can flag a review. It stays up until an admin hides it or keeps it.
export async function reportReview(formData: FormData) {
  const dormId = String(formData.get("dorm_id") ?? "");
  const reviewId = String(formData.get("review_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(dormId) || !/^[0-9a-f-]{36}$/i.test(reviewId)) redirect("/dorms");
  if (!hasSupabase) redirect(`/dorms/${dormId}#reviews`);
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect(`/login?next=/dorms/${dormId}`);
  await sb.rpc("report_review", { review: reviewId });
  redirect(`/dorms/${dormId}?flagged=1#reviews`);
}
