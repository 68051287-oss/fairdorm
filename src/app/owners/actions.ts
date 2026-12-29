"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { photoUrlFrom } from "@/lib/uploads";

async function signedIn() {
  if (!hasSupabase) redirect("/owners?error=demo");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login?next=/owners");
  return { sb, uid: data.user.id };
}

// Step 1a: send a 6-digit code. No SMS provider yet: while demo tools are on, the code comes back to show on screen.
export async function requestPhoneCode(formData: FormData) {
  const { sb } = await signedIn();
  const { data, error } = await sb.rpc("request_phone_code", { p: String(formData.get("phone") ?? "") });
  if (error) redirect("/owners?error=phone#start");
  redirect(`/owners?sent=1${data ? `&demo_code=${data}` : ""}#start`);
}

// Step 1b: check the code
export async function verifyPhoneCode(formData: FormData) {
  const { sb } = await signedIn();
  const { data } = await sb.rpc("verify_phone_code", { c: String(formData.get("code") ?? "") });
  redirect(data ? "/owners?verified=1#start" : "/owners?sent=1&error=code#start");
}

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

// Step 2: add the dorm. It stays a draft until an admin checks the documents.
export async function submitDorm(formData: FormData) {
  const { sb, uid } = await signedIn();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const rentMin = int(formData.get("rent_min"), 500, 100000);
  if (!name || !rentMin) redirect("/owners?verified=1&error=dorm#start");

  const travel = String(formData.get("walk_min") ?? "") ? [{ place: "KMITL front gate", time: `${int(formData.get("walk_min"), 0, 120)} min walk` }] : [];
  const { data: dorm, error } = await sb
    .from("dorms")
    .insert({
      university_id: "kmitl",
      owner_id: uid,
      name,
      address: String(formData.get("address") ?? "").slice(0, 160) || null,
      distance_m: int(formData.get("distance_m"), 0, 20000),
      walk_min: int(formData.get("walk_min"), 0, 120),
      rent_min: rentMin,
      rent_max: int(formData.get("rent_max"), 500, 100000),
      room_for_two: formData.get("room_for_two") === "on",
      advertised_elec_rate: rate(formData.get("elec_rate"), 50),
      advertised_water_rate: rate(formData.get("water_rate"), 200),
      advertised_other_fees: int(formData.get("other_fees"), 0, 20000) ?? 0,
      rooms_available: int(formData.get("rooms_available"), 0, 1000) ?? 0,
      vacancy_confirmed_at: new Date().toISOString(),
      units_total: int(formData.get("units_total"), 1, 5000),
      licensed_dormitory: formData.get("licensed") === "yes",
      utility_cost_per_unit: rate(formData.get("utility_cost"), 50),
      travel,
      photo_url: photoUrlFrom(sb, uid, String(formData.get("photo_path") ?? "")),
    })
    .select("id")
    .single();
  if (error || !dorm) redirect("/owners?verified=1&error=save#start");

  await sb.from("verifications").insert({
    user_id: uid,
    dorm_id: dorm.id,
    kind: "owner",
    status: "pending",
    checks: { phone: true, documents: null, pin: null },
    proof_path: String(formData.get("proof_path") ?? "").startsWith(`${uid}/`) ? String(formData.get("proof_path")).slice(0, 200) : null,
    note: `New dorm: ${name}. Documents: ${String(formData.get("proof") ?? "Land title or house registration").slice(0, 60)}`,
  });
  revalidatePath("/owner");
  redirect("/owner?submitted=1");
}
