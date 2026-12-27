"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";

const pick = <T extends string>(v: FormDataEntryValue | null, allowed: readonly T[]) => (allowed.includes(String(v) as T) ? (String(v) as T) : null);

// Verified students only. The database checks this again.
export async function createRoommatePost(formData: FormData) {
  if (!hasSupabase) redirect("/roommates?error=demo");
  const sb = await createClient();
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) redirect("/login?next=/roommates");

  const name = String(formData.get("display_name") ?? "").trim().slice(0, 30);
  const gender = pick(formData.get("gender"), ["female", "male", "other"] as const);
  const roomWith = pick(formData.get("room_with"), ["same", "any"] as const);
  const budget = Math.round(Number(formData.get("budget_max")));
  const year = Math.round(Number(formData.get("year"))) || null;
  const moveIn = String(formData.get("move_in") ?? "");
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 40);
  if (!name || !gender || !roomWith || !(budget >= 500 && budget <= 50000) || !contact) redirect("/roommates?error=form#post");

  const { error } = await sb.from("roommate_posts").insert({
    user_id: auth.user.id,
    display_name: name,
    gender,
    room_with: roomWith,
    faculty: String(formData.get("faculty") ?? "").slice(0, 80) || null,
    year: year && year >= 1 && year <= 8 ? year : null,
    budget_max: budget,
    move_in: /^\d{4}-\d{2}$/.test(moveIn) ? `${moveIn}-01` : null,
    sleep: pick(formData.get("sleep"), ["early", "late", "flexible"] as const),
    clean: pick(formData.get("clean"), ["very", "normal", "relaxed"] as const),
    about: String(formData.get("about") ?? "").trim().slice(0, 400) || null,
    contact,
  });
  if (error) redirect("/roommates?error=denied#post");
  revalidatePath("/roommates");
  redirect("/roommates?posted=1");
}

export async function closeRoommatePost(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!hasSupabase || !/^[0-9a-f-]{36}$/i.test(id)) redirect("/roommates");
  const sb = await createClient();
  await sb.from("roommate_posts").update({ status: "closed" }).eq("id", id);
  revalidatePath("/roommates");
  redirect("/roommates");
}
