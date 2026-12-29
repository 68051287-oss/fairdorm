"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { photoUrlFrom } from "@/lib/uploads";

// The database only lets owners change their own dorm, and never its status or badges.
async function ownerClient() {
  if (!hasSupabase) redirect("/owner");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login?next=/owner");
  return { sb, uid: data.user.id };
}

const idOf = (f: FormData) => {
  const id = String(f.get("dorm_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/owner");
  return id;
};
const int = (v: FormDataEntryValue | null, min: number, max: number) => {
  if (v === null || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
};
const rate = (v: FormDataEntryValue | null, max: number) => {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 100) / 100 : null;
};

export async function confirmVacancy(formData: FormData) {
  const id = idOf(formData);
  const { sb, uid } = await ownerClient();
  await sb.from("dorms").update({ rooms_available: int(formData.get("rooms_available"), 0, 1000) ?? 0, vacancy_confirmed_at: new Date().toISOString() }).eq("id", id).eq("owner_id", uid);
  revalidatePath("/owner");
  redirect(`/owner?saved=vacancy#d-${id}`);
}

export async function updatePrices(formData: FormData) {
  const id = idOf(formData);
  const rentMin = int(formData.get("rent_min"), 500, 100000);
  if (!rentMin) redirect(`/owner?error=price#d-${id}`);
  const { sb, uid } = await ownerClient();
  await sb
    .from("dorms")
    .update({
      rent_min: rentMin,
      rent_max: int(formData.get("rent_max"), 500, 100000),
      advertised_elec_rate: rate(formData.get("elec_rate"), 50),
      advertised_water_rate: rate(formData.get("water_rate"), 200),
      advertised_other_fees: int(formData.get("other_fees"), 0, 20000) ?? 0,
      utility_cost_per_unit: rate(formData.get("utility_cost"), 50),
    })
    .eq("id", id)
    .eq("owner_id", uid);
  revalidatePath("/owner");
  redirect(`/owner?saved=price#d-${id}`);
}

export async function replyToReview(formData: FormData) {
  const review = String(formData.get("review_id") ?? "");
  const dorm = idOf(formData);
  if (!/^[0-9a-f-]{36}$/i.test(review)) redirect("/owner");
  const { sb } = await ownerClient();
  await sb.rpc("owner_reply", { review, reply: String(formData.get("reply") ?? "") });
  revalidatePath("/owner");
  revalidatePath(`/dorms/${dorm}`);
  redirect(`/owner?saved=reply#d-${dorm}`);
}

export async function updatePhoto(formData: FormData) {
  const id = idOf(formData);
  const { sb, uid } = await ownerClient();
  const url = photoUrlFrom(sb, uid, String(formData.get("photo_path") ?? ""));
  if (url) await sb.from("dorms").update({ photo_url: url }).eq("id", id).eq("owner_id", uid);
  revalidatePath("/owner");
  revalidatePath(`/dorms/${id}`);
  redirect(`/owner?saved=${url ? "photo" : "nophoto"}#d-${id}`);
}
