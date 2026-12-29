"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { isRude } from "@/lib/moderation";

const rudeError = (e: { message?: string } | null) => Boolean(e?.message?.includes("FD_RUDE"));

const pick = <T extends string>(v: FormDataEntryValue | null, allowed: readonly T[]) => (allowed.includes(String(v) as T) ? (String(v) as T) : null);
const uuid = (v: FormDataEntryValue | null) => (/^[0-9a-f-]{36}$/i.test(String(v ?? "")) ? String(v) : null);

async function signedIn(next = "/roommates") {
  if (!hasSupabase) redirect("/roommates?error=demo");
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect(`/login?next=${next}`);
  return { sb, uid: data.user.id };
}

// Verified students only. Posting a room needs an approved stay there. The database checks both again.
export async function createRoommatePost(formData: FormData) {
  const { sb, uid } = await signedIn();
  const kind = pick(formData.get("kind"), ["looking", "has_room"] as const) ?? "looking";
  const name = String(formData.get("display_name") ?? "").trim().slice(0, 30);
  const gender = pick(formData.get("gender"), ["female", "male", "other"] as const);
  const roomWith = pick(formData.get("room_with"), ["same", "any"] as const);
  const budget = Math.round(Number(formData.get("budget_max")));
  const year = Math.round(Number(formData.get("year"))) || null;
  const moveIn = String(formData.get("move_in") ?? "");
  const contact = String(formData.get("contact") ?? "").trim().slice(0, 40);
  const dormId = kind === "has_room" ? uuid(formData.get("dorm_id")) : null;
  const roomRent = kind === "has_room" ? Math.round(Number(formData.get("room_rent"))) || null : null;
  if (!name || !gender || !roomWith || !(budget >= 500 && budget <= 50000) || !contact) redirect("/roommates?error=form#post");
  if (kind === "has_room" && (!dormId || !roomRent)) redirect("/roommates?error=room#post");
  if (isRude(name, String(formData.get("about") ?? ""), String(formData.get("faculty") ?? ""))) redirect("/roommates?error=rude#post");

  const { error } = await sb.from("roommate_posts").insert({
    user_id: uid,
    kind,
    dorm_id: dormId,
    room_rent: roomRent,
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
  if (error) redirect(`/roommates?error=${rudeError(error) ? "rude" : kind === "has_room" ? "room_denied" : "denied"}#post`);
  revalidatePath("/roommates");
  redirect("/roommates?posted=1");
}

export async function closeRoommatePost(formData: FormData) {
  const id = uuid(formData.get("id"));
  if (!id) redirect("/roommates");
  const { sb } = await signedIn();
  await sb.from("roommate_posts").update({ status: "closed" }).eq("id", id);
  revalidatePath("/roommates");
  redirect("/roommates");
}

// Ask to connect. Nothing is shared until the other student accepts.
export async function askToConnect(formData: FormData) {
  const post = uuid(formData.get("post_id"));
  if (!post) redirect("/roommates");
  const msg = String(formData.get("message") ?? "");
  if (isRude(msg)) redirect("/roommates?error=rude_ask#connections");
  const { sb } = await signedIn();
  const { data: rid, error } = await sb.rpc("send_roommate_request", { post, msg });
  if (error) redirect(`/roommates?error=${rudeError(error) ? "rude_ask" : "ask"}#connections`);
  if (rid) {
    const { data: req } = await sb.from("roommate_requests").select("status").eq("id", rid).maybeSingle();
    if (req?.status === "accepted") redirect(`/roommates/chat/${rid}`); // a sample student accepts at once
  }
  revalidatePath("/roommates");
  redirect("/roommates?asked=1#connections");
}

export async function answerRequest(formData: FormData) {
  const req = uuid(formData.get("id"));
  if (!req) redirect("/roommates");
  const accept = formData.get("accept") === "1";
  const { sb } = await signedIn();
  await sb.rpc("respond_roommate_request", { req, accept });
  revalidatePath("/roommates");
  redirect(accept ? `/roommates/chat/${req}` : "/roommates?declined=1#connections");
}

export async function sendMessage(formData: FormData) {
  const req = uuid(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim().slice(0, 1000);
  if (!req) redirect("/roommates");
  if (isRude(body)) redirect(`/roommates/chat/${req}?error=rude&draft=${encodeURIComponent(body.slice(0, 300))}#send`);
  const { sb, uid } = await signedIn(`/roommates/chat/${req}`);
  if (body) {
    const { error } = await sb.from("roommate_messages").insert({ request_id: req, sender: uid, body });
    if (rudeError(error)) redirect(`/roommates/chat/${req}?error=rude#send`);
  }
  revalidatePath(`/roommates/chat/${req}`);
  redirect(`/roommates/chat/${req}#end`);
}

// End a chat: closes every request between the two students and hides each other's LINE ID.
export async function endChat(formData: FormData) {
  const req = uuid(formData.get("id"));
  if (!req) redirect("/roommates");
  const { sb } = await signedIn();
  await sb.rpc("close_roommate_chat", { req });
  revalidatePath("/roommates");
  redirect("/roommates?ended=1#connections");
}
