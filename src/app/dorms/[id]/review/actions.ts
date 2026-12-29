"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isRude } from "@/lib/moderation";
import { createClient, hasSupabase } from "@/lib/supabase/server";

const int = (v: FormDataEntryValue | null, min: number, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const num = (v: FormDataEntryValue | null, min: number, max: number) => {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
};

// Verified tenants only. The database checks this again (row level security).
export async function submitReview(formData: FormData) {
  const dormId = String(formData.get("dorm_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(dormId)) redirect("/dorms");
  const back = `/dorms/${dormId}/review`;
  if (!hasSupabase) redirect(`${back}?error=demo`);

  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect(`/login?next=${back}`);

  const thisYear = new Date().getFullYear();
  const from = int(formData.get("stayed_from"), 2000, thisYear);
  const toRaw = formData.get("stayed_to");
  const to = toRaw === "now" ? null : int(toRaw, 2000, thisYear);
  const ratings = ["rating_clean", "rating_safety", "rating_noise", "rating_repairs"].map((k) => int(formData.get(k), 1, 5));
  const body = String(formData.get("body") ?? "").trim().slice(0, 1500);
  const deposit = String(formData.get("deposit") ?? "");
  const depositDays = int(formData.get("deposit_days"), 0, 365);

  const month = String(formData.get("month") ?? "");
  const rent = int(formData.get("rent"), 500, 100000);
  const elecRate = num(formData.get("elec_rate"), 0, 50);
  const waterRate = num(formData.get("water_rate"), 0, 200);
  const elecBill = int(formData.get("elec_bill"), 0, 20000) ?? 0;
  const waterBill = int(formData.get("water_bill"), 0, 5000) ?? 0;
  const other = int(formData.get("other_fees"), 0, 20000) ?? 0;

  if (!from || (to !== null && to < from) || ratings.some((r) => r === null) || body.length < 20 || !rent || !/^\d{4}-\d{2}$/.test(month))
    redirect(`${back}?error=form`);
  if (isRude(body)) redirect(`${back}?error=rude`);

  const { error: e1 } = await sb.from("reviews").insert({
    dorm_id: dormId,
    user_id: auth.user.id,
    stayed_from: from,
    stayed_to: to,
    rating_clean: ratings[0],
    rating_safety: ratings[1],
    rating_noise: ratings[2],
    rating_repairs: ratings[3],
    body,
    deposit_returned: deposit === "yes" ? true : deposit === "no" ? false : null,
    deposit_days: deposit === "yes" ? depositDays : null,
  });
  if (e1) redirect(`${back}?error=${e1.code === "23505" ? "dup" : e1.message?.includes("FD_RUDE") ? "rude" : "denied"}`);

  await sb.from("cost_reports").insert({
    dorm_id: dormId,
    user_id: auth.user.id,
    month: `${month}-01`,
    rent,
    elec_rate: elecRate,
    water_rate: waterRate,
    other_fees: other,
    total: rent + elecBill + waterBill + other,
  });

  revalidatePath(`/dorms/${dormId}`);
  redirect(`/dorms/${dormId}?reviewed=1`);
}
